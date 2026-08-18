// ssh-cloud-dev host half: SSH engine + JSON RPC over HTTP (/dsh-ssh-api)
// + model tools (ssh_*) + system prompt section.
import { defineTool } from '@deepseek-ai/dsh-tools';
import pty from 'node-pty';

export const name = 'ssh-cloud-dev';

// Hard dependencies: these services are provided by host bundle rows; waiting
// for them guarantees they exist when apply() runs (ctx.get at apply time can
// return undefined while the service is still initializing).
export const inject = ['webServer', 'tools', 'systemPrompt'];

export function apply(ctx) {
  const state = {
    cfg: null,
    connected: false,
    connecting: false,
    lastError: null,
  };
  let term = null;
  let homeCache = null;
  let cwdCache = null;

  async function hostCwd() {
    if (cwdCache) return cwdCache;
    try {
      const sp = ctx.get('sandboxPolicy');
      if (sp && typeof sp.workspaceRoot === 'string' && sp.workspaceRoot) {
        cwdCache = sp.workspaceRoot;
        return cwdCache;
      }
    } catch (e) {}
    try {
      const fs = ctx.get('fs');
      if (fs && typeof fs.resolve === 'function' && typeof fs.processPath === 'function') {
        const t = await fs.resolve('.');
        cwdCache = fs.processPath(t);
        return cwdCache;
      }
    } catch (e) {}
    cwdCache = '.';
    return cwdCache;
  }

  function shq(s) {
    return "'" + String(s).replace(/'/g, "'\\''") + "'";
  }
  function escDq(s) {
    return String(s).replace(/(["$\\])/g, '\\$1');
  }
  function P(p) {
    const s = String(p);
    if (s === '~') return '"$HOME"';
    if (s.indexOf('~/') === 0) return '"$HOME/' + escDq(s.slice(2)) + '"';
    return shq(s);
  }
  function rand() {
    return Math.random().toString(36).slice(2, 10);
  }
  function baseArgs() {
    const c = state.cfg;
    const args = ['-o', 'StrictHostKeyChecking=accept-new', '-o', 'ConnectTimeout=15'];
    if (c.auth !== 'password') {
      args.push('-o', 'BatchMode=yes');
      if (c.keyPath) args.push('-i', c.keyPath);
    }
    args.push('-p', String(c.port || 22), c.user + '@' + c.host);
    return args;
  }

  async function localRun(argv) {
    const sub = ctx.get('subprocess');
    const cwd = await hostCwd();
    const h = sub.spawn({
      argv,
      cwd,
      stdio: {
        stdin: 'ignore',
        stdout: { maxBytes: 262144, spill: { maxBytes: 4194304 } },
        stderr: { maxBytes: 262144, spill: { maxBytes: 4194304 } },
      },
      graceMs: 3000,
    });
    let outcome = null;
    try { outcome = await h.done; } catch (e) { outcome = { exitCode: -1, signal: null }; }
    const rd = (r) => { if (!r) return ''; try { return r.readFrom(0).text || ''; } catch (e) { return ''; } };
    return { exitCode: outcome.exitCode, stdout: rd(h.collected && h.collected.stdout), stderr: rd(h.collected && h.collected.stderr) };
  }

  async function homeDir() {
    if (homeCache) return homeCache;
    try {
      const r = await localRun(['cmd', '/c', 'echo', '%USERPROFILE%']);
      const hh = String(r.stdout || '').trim();
      if (r.exitCode === 0 && hh) { homeCache = hh.replace(/\\$/, ''); return homeCache; }
    } catch (e) {}
    homeCache = '';
    return homeCache;
  }

  async function readLocalFile(path) {
    const fs = ctx.get('fs');
    if (fs && typeof fs.resolve === 'function' && typeof fs.readText === 'function') {
      try {
        const t = await fs.resolve(path);
        return await fs.readText(t);
      } catch (e) {}
    }
    const ps = "Get-Content -Raw -LiteralPath '" + String(path).replace(/'/g, "''") + "' -Encoding UTF8";
    const r = await localRun(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', ps]);
    if (r.exitCode === 0) return r.stdout;
    throw new Error('无法读取 ' + path + '：' + String(r.stderr || r.stdout || '').trim().slice(0, 200));
  }

  function parseSshConfig(text) {
    const servers = [];
    let cur = null;
    for (const rawLine of String(text).split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.charAt(0) === '#') continue;
      const m = /^([A-Za-z][\w.-]*)\s+(.+)$/.exec(line);
      if (!m) continue;
      const key = m[1].toLowerCase();
      const val = m[2].trim();
      if (key === 'host') {
        if (cur && cur.hostName) servers.push(cur);
        if (val.indexOf('*') >= 0 || val.indexOf('?') >= 0) { cur = null; continue; }
        cur = { alias: val, hostName: '', user: '', port: 22, identityFile: '' };
      } else if (cur) {
        if (key === 'hostname') cur.hostName = val;
        else if (key === 'user') cur.user = val;
        else if (key === 'port') cur.port = Number(val) || 22;
        else if (key === 'identityfile') cur.identityFile = val;
      }
    }
    if (cur && cur.hostName) servers.push(cur);
    return servers;
  }

  async function sshSpawn(extraArgv, opts) {
    const sub = ctx.get('subprocess');
    const timer = ctx.get('timer');
    if (!sub || typeof sub.spawn !== 'function') throw new Error('当前环境没有 subprocess 服务，无法执行 SSH');
    const cwd = await hostCwd();
    const h = sub.spawn({
      argv: ['ssh'].concat(extraArgv),
      cwd,
      stdio: {
        stdin: 'ignore',
        stdout: { maxBytes: 262144, spill: { maxBytes: 33554432 } },
        stderr: { maxBytes: 262144, spill: { maxBytes: 33554432 } },
      },
      graceMs: 3000,
    });
    let timedOut = false;
    const disposers = [];
    if (opts && opts.timeoutMs && timer && typeof timer.timeout === 'function') {
      disposers.push(timer.timeout(() => { timedOut = true; h.terminate(); }, opts.timeoutMs));
    }
    if (opts && opts.signal && typeof opts.signal.addEventListener === 'function' && !opts.signal.aborted) {
      const onAbort = () => { timedOut = true; h.terminate(); };
      opts.signal.addEventListener('abort', onAbort, { once: true });
      disposers.push(() => opts.signal.removeEventListener('abort', onAbort));
    }
    let outcome = null;
    try { outcome = await h.done; } catch (e) { outcome = { exitCode: -2, signal: null }; }
    for (const d of disposers) { try { d(); } catch (e) {} }
    const readOut = (r) => { if (!r) return ''; try { return r.readFrom(0).text || ''; } catch (e) { return ''; } };
    return {
      exitCode: outcome.exitCode,
      stdout: readOut(h.collected && h.collected.stdout),
      stderr: readOut(h.collected && h.collected.stderr),
      timedOut,
    };
  }

  function cleanPty(raw, command) {
    const lines = String(raw).replace(/\r\n/g, '\n').split('\n');
    const out = [];
    for (const l of lines) {
      const t = l.trim();
      if (!t) continue;
      if (/Warning:|Permanently added|password:$|^yes$/i.test(t)) continue;
      if (t === String(command).trim()) continue;
      if (/^[\w.+-]+@[\w.\-]+:[^ ]*[#$]$/.test(t)) continue;
      out.push(l);
    }
    return out.join('\n').trim();
  }

  async function sshExe() {
    try {
      const sub = ctx.get('subprocess');
      if (sub && typeof sub.resolveExecutable === 'function') {
        const p = await sub.resolveExecutable('ssh');
        if (p) return p;
      }
    } catch (e) {}
    return 'ssh';
  }

  async function sshRunPty(command, opts) {
    const timer = ctx.get('timer');
    if (!pty) throw new Error('node-pty 不可用，无法使用密码认证；请改用密钥认证');
    const token = rand();
    const remote = '{ ' + command + '; printf "\\n__DSH_DONE__' + token + ' __DSH_RC__$?\\n"; } 2>&1';
    const cwd = await hostCwd();
    const exe = await sshExe();
    const p = pty.spawn(exe, ['-tt', '-o', 'LogLevel=ERROR'].concat(baseArgs(), ['--', remote]), {
      name: 'xterm-256color',
      cols: 140,
      rows: 40,
      cwd,
      useConpty: true,
    });
    let buf = '';
    let pwSent = false;
    let yesSent = false;
    let settled = false;
    return new Promise((resolve) => {
      let timerDisp = null;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        if (timerDisp) { try { timerDisp(); } catch (e) {} }
        try { p.kill(); } catch (e) {}
        resolve(result);
      };
      if (opts && opts.timeoutMs && timer && typeof timer.timeout === 'function') {
        timerDisp = timer.timeout(() => finish({ exitCode: -1, stdout: buf, stderr: '', timedOut: true }), opts.timeoutMs);
      }
      p.onExit(({ exitCode }) => {
        if (!settled && buf.indexOf('__DSH_DONE__' + token) < 0) {
          finish({ exitCode: exitCode == null ? -2 : exitCode, stdout: buf, stderr: '', timedOut: false });
        }
      });
      try {
        p.onData((chunk) => {
          if (settled) return;
          buf += String(chunk);
          if (!yesSent && /yes\/no/i.test(buf)) { yesSent = true; try { p.write('yes\r'); } catch (e) {} }
          if (!pwSent && /[Pp]assword:/i.test(buf)) {
            pwSent = true;
            try { p.write(String((state.cfg && state.cfg.password) || '') + '\r'); } catch (e) {}
          } else if (pwSent && /Permission denied/i.test(buf) && buf.indexOf('__DSH_DONE__' + token) < 0) {
            finish({ exitCode: 5, stdout: buf, stderr: '', timedOut: false });
          }
          const m = buf.indexOf('__DSH_DONE__' + token);
          if (m >= 0) {
            const rc = /__DSH_RC__(-?\d+)/.exec(buf);
            finish({ exitCode: rc ? Number(rc[1]) : 0, stdout: cleanPty(buf.slice(0, m), command), stderr: '', timedOut: false });
          }
        });
      } catch (e) {
        finish({ exitCode: -3, stdout: buf, stderr: String((e && e.message) || e), timedOut: false });
      }
    });
  }

  async function sshRun(command, opts) {
    if (!state.cfg) throw new Error('未配置 SSH 连接，请先连接服务器');
    if (state.cfg.auth === 'password') return sshRunPty(command, opts || {});
    return sshSpawn(baseArgs().concat(['--', command]), opts || {});
  }

  function requireConn() {
    if (!state.connected || !state.cfg) throw new Error('尚未连接 SSH 服务器。请先双击顶栏「代码模式」按钮选择服务器，或在面板设置中连接。');
  }

  function withCd(command, cwd) {
    const dir = (cwd && String(cwd).trim()) || state.cfg.projectDir || '~';
    return 'cd ' + P(dir) + ' || { echo ' + shq('[dsh] 目录不存在: ' + dir) + '; exit 2; }; ' + command;
  }

  async function sshListDir(path) {
    // ls -Ap is supported by every Linux; --group-directories-first puts
    // folders first (GNU). Parsing is line-based: trailing '/' marks a dir.
    let r = await sshRun('ls -Ap --group-directories-first ' + P(path), { timeoutMs: 20000 });
    if (r.exitCode !== 0) {
      const fb = await sshRun('ls -Ap ' + P(path), { timeoutMs: 20000 });
      if (fb.exitCode !== 0) {
        const detail = String(r.stderr || r.stdout || '').trim();
        return { error: '目录不存在或无法访问: ' + path + (detail ? '（' + detail.slice(0, 200) + '）' : '') };
      }
      r = fb;
    }
    const entries = String(r.stdout).split('\n').filter(Boolean).map((n) => {
      if (n.slice(-1) === '/') return { name: n.slice(0, -1), type: 'dir', size: 0 };
      return { name: n, type: 'file', size: 0 };
    });
    entries.sort((a, b) => {
      const da = a.type === 'dir' ? 0 : 1;
      const db = b.type === 'dir' ? 0 : 1;
      if (da !== db) return da - db;
      return String(a.name).localeCompare(String(b.name), 'zh');
    });
    return { entries };
  }

  async function sshReadFile(path, maxBytes) {
    const mb = Math.max(1024, Math.min(Number(maxBytes) || 1048576, 8388608));
    const cmd = 'printf \'SIZE=\'; wc -c < ' + P(path) + ' 2>/dev/null || echo -1; printf \'B64=\'; head -c ' + mb + ' ' + P(path) + ' 2>/dev/null | base64 | tr -d \'\\n\'; echo';
    const r = await sshRun(cmd, { timeoutMs: 30000 });
    if (r.exitCode !== 0) return { error: String(r.stderr || r.stdout || '读取失败').trim() };
    const sizeM = /SIZE=(-?\d+)/.exec(r.stdout);
    if (!sizeM || sizeM[1] === '-1') return { error: '文件不存在或不是普通文件: ' + path };
    const size = Number(sizeM[1]);
    const b64M = /B64=([A-Za-z0-9+/=]*)/.exec(r.stdout);
    let content = '';
    let binary = false;
    if (b64M && b64M[1]) {
      try {
        const decoded = Buffer.from(b64M[1], 'base64');
        if (decoded.indexOf(0) >= 0) { binary = true; }
        else { content = decoded.toString('utf8'); }
      } catch (e) { binary = true; content = ''; }
    }
    return { content, size, truncated: size > mb, binary };
  }

  async function sshWriteFile(path, content) {
    const b64 = Buffer.from(String(content), 'utf8').toString('base64');
    if (b64.length > 2200000) return { error: '文件过大（超过约 1.6MB），请分块写入' };
    const s = String(path);
    const i = s.lastIndexOf('/');
    const dir = i <= 0 ? '/' : s.slice(0, i);
    const cmd = 'mkdir -p ' + P(dir) + ' && printf \'%s\' \'' + b64 + '\' | base64 -d > ' + P(s);
    const r = await sshRun(cmd, { timeoutMs: 30000 });
    if (r.exitCode === 0) return { ok: true };
    return { error: String(r.stderr || r.stdout || '写入失败').trim() };
  }

  async function sshRename(path, newName) {
    const s = String(path);
    const i = s.lastIndexOf('/');
    const dir = i <= 0 ? '/' : s.slice(0, i);
    const np = dir === '/' ? '/' + newName : dir + '/' + newName;
    const r = await sshRun('mv -- ' + P(s) + ' ' + P(np), { timeoutMs: 20000 });
    return r.exitCode === 0 ? { ok: true } : { error: String(r.stderr || '重命名失败').trim() };
  }

  async function sshDelete(path, recursive) {
    const cmd = recursive ? 'rm -rf -- ' + P(path) : 'rm -f -- ' + P(path);
    const r = await sshRun(cmd, { timeoutMs: 20000 });
    return r.exitCode === 0 ? { ok: true } : { error: String(r.stderr || '删除失败').trim() };
  }

  async function sshMkdir(path) {
    const r = await sshRun('mkdir -p -- ' + P(path), { timeoutMs: 20000 });
    return r.exitCode === 0 ? { ok: true } : { error: String(r.stderr || '创建失败').trim() };
  }

  async function sshExecBg(command, cwd, logPath) {
    const dir = (cwd && String(cwd).trim()) || state.cfg.projectDir || '~';
    const log = (logPath && String(logPath).trim()) || ('/tmp/dsh-bg-' + rand() + '.log');
    const inner = 'cd ' + P(dir) + ' || exit 2; ' + command;
    const cmd = 'nohup sh -c ' + shq(inner) + ' > ' + P(log) + ' 2>&1 < /dev/null & echo $!';
    const r = await sshRun(cmd, { timeoutMs: 15000 });
    const m = /\d+/.exec(r.stdout);
    if (m) return { pid: Number(m[0]), logPath: log };
    return { error: String(r.stderr || r.stdout || '启动失败').trim() };
  }

  async function sshProcCheck(pid) {
    const r = await sshRun('kill -0 ' + Number(pid) + ' 2>/dev/null && echo RUNNING || echo DONE', { timeoutMs: 15000 });
    return { running: /RUNNING/.test(r.stdout) };
  }

  async function sshProcKill(pid) {
    const r = await sshRun('kill ' + Number(pid) + ' 2>/dev/null; echo $?', { timeoutMs: 15000 });
    return { ok: r.exitCode === 0 };
  }

  async function termStart() {
    if (term && !term.exited) return { ok: true };
    if (!state.cfg) return { ok: false, error: '未配置 SSH 连接' };
    if (!state.connected) return { ok: false, error: '尚未连接服务器，请先连接' };
    if (!pty) return { ok: false, error: 'node-pty 不可用，无法启动终端' };
    const cwd = await hostCwd();
    const exe = await sshExe();
    let p = null;
    try {
      p = pty.spawn(exe, ['-t', '-o', 'LogLevel=ERROR'].concat(baseArgs()), {
        name: 'xterm-256color',
        cols: 132,
        rows: 40,
        cwd,
        useConpty: true,
      });
    } catch (e) {
      return { ok: false, error: '终端启动失败: ' + String((e && e.message) || e) };
    }
    const t = { proc: p, buf: '', off: 0, exited: false, pwSent: false, yesSent: false };
    term = t;
    p.onData((chunk) => {
      if (term !== t) return;
      t.buf += String(chunk);
      if (t.buf.length > 1048576) {
        const drop = t.buf.length - 1048576;
        t.buf = t.buf.slice(drop);
        if (t.off > drop) t.off -= drop; else t.off = 0;
      }
      if (!t.yesSent && /yes\/no/i.test(t.buf)) { t.yesSent = true; try { p.write('yes\r'); } catch (e) {} }
      if (!t.pwSent && /[Pp]assword:/i.test(t.buf) && state.cfg && state.cfg.auth === 'password') {
        t.pwSent = true;
        try { p.write(String(state.cfg.password || '') + '\r'); } catch (e) {}
      }
    });
    p.onExit(() => { if (term === t) { t.exited = true; term = null; } });
    return { ok: true };
  }

  async function doConnect(args) {
    const host = String(args.host || '').trim();
    const user = String(args.user || '').trim();
    const port = Number(args.port) || 22;
    const auth = args.auth === 'password' ? 'password' : 'key';
    const keyPath = String(args.keyPath || '').trim();
    const projectDir = String(args.projectDir || '').trim() || '~';
    const password = String(args.password || '');
    if (!host || !user) return { ok: false, error: '请填写主机地址和用户名' };
    if (auth === 'key' && !keyPath) return { ok: false, error: '请填写密钥文件路径（或改用密码认证）' };
    state.cfg = { host, user, port, auth, keyPath, password, projectDir };
    state.connecting = true;
    state.connected = false;
    state.lastError = null;
    try {
      const sub = ctx.get('subprocess');
      let exe = 'ssh';
      try { exe = await sub.resolveExecutable('ssh'); } catch (e) { state.lastError = '未找到 ssh 客户端: ' + ((e && e.message) || e); return { ok: false, error: state.lastError }; }
      const r = await sshRun('echo DSH_CONNECT_OK; whoami', { timeoutMs: 30000 });
      if (r.exitCode === 0) {
        state.connected = true;
        const who = String(r.stdout).split('\n').filter((l) => l.trim() && l.indexOf('DSH_CONNECT_OK') < 0).join(' ').trim();
        return { ok: true, exe, whoami: who };
      }
      state.lastError = String(r.stderr || r.stdout || '连接失败').trim().slice(0, 500);
      return { ok: false, error: 'SSH 连接失败 (exit ' + r.exitCode + '): ' + state.lastError };
    } catch (e) {
      state.lastError = String((e && e.message) || e);
      return { ok: false, error: state.lastError };
    } finally {
      state.connecting = false;
    }
  }

  // ---- HTTP JSON RPC ----
  const handlers = {
    'get-state': async () => {
      const c = state.cfg;
      return {
        connected: state.connected,
        connecting: state.connecting,
        host: c ? c.host : '',
        port: c ? c.port : 22,
        user: c ? c.user : '',
        auth: c ? c.auth : 'key',
        keyPath: c ? c.keyPath : '',
        projectDir: c ? c.projectDir : '',
        error: state.lastError,
      };
    },
    'list-ssh-servers': async () => {
      try {
        const home = await homeDir();
        if (!home) return { servers: [], configPath: null, error: '无法获取用户主目录（%USERPROFILE%）' };
        const cfgPath = home + '\\.ssh\\config';
        const text = await readLocalFile(cfgPath);
        const servers = parseSshConfig(text);
        for (const s of servers) {
          if (s.identityFile) {
            if (s.identityFile === '~') s.identityFile = home;
            else if (s.identityFile.indexOf('~/') === 0) s.identityFile = home + s.identityFile.slice(1).replace(/\//g, '\\');
            else s.identityFile = s.identityFile.replace(/\//g, '\\');
          }
        }
        return { servers, configPath: cfgPath };
      } catch (e) {
        return { servers: [], configPath: null, error: String((e && e.message) || e) };
      }
    },
    'connect': async (args) => doConnect(args || {}),
    'disconnect': async () => {
      const t = term;
      term = null;
      if (t && t.proc) { try { t.proc.kill(); } catch (e) {} }
      state.cfg = null;
      state.connected = false;
      state.lastError = null;
      return { ok: true };
    },
    'list-dir': async (args) => safe(() => sshListDir(String((args || {}).path || ''))),
    'read-file': async (args) => safe(() => sshReadFile(String((args || {}).path || ''), (args || {}).maxBytes)),
    'write-file': async (args) => safe(() => sshWriteFile(String((args || {}).path || ''), String((args || {}).content || ''))),
    'mkdir': async (args) => safe(() => sshMkdir(String((args || {}).path || ''))),
    'delete': async (args) => safe(() => sshDelete(String((args || {}).path || ''), !!((args || {}).recursive))),
    'rename': async (args) => safe(() => sshRename(String((args || {}).path || ''), String((args || {}).newName || ''))),
    'exec': async (args) => safe(() => sshRun(withCd(String((args || {}).command || ''), (args || {}).cwd), { timeoutMs: Number((args || {}).timeoutMs) || 120000 })),
    'exec-bg': async (args) => safe(() => sshExecBg(String((args || {}).command || ''), (args || {}).cwd, (args || {}).logPath)),
    'proc-check': async (args) => safe(() => sshProcCheck((args || {}).pid)),
    'proc-kill': async (args) => safe(() => sshProcKill((args || {}).pid)),
    'term-start': async () => termStart(),
    'term-write': async (args) => {
      if (!term || term.exited) return { ok: false, error: '终端未启动或已退出' };
      try { term.proc.write(String((args || {}).text || '')); return { ok: true }; } catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
    },
    'term-read': async () => {
      if (!term) return { text: '', active: false };
      const t = term;
      const text = t.buf.slice(t.off);
      t.off = t.buf.length;
      return { text, active: !t.exited };
    },
    'term-clear': async () => {
      if (term) { term.buf = ''; term.off = 0; }
      return { ok: true };
    },
    'term-kill': async () => {
      const t = term;
      term = null;
      if (t && t.proc) { try { t.proc.kill(); } catch (e) {} }
      return { ok: true };
    },
  };
  const safe = (fn) => Promise.resolve().then(fn).catch((e) => ({ error: String((e && e.message) || e) }));

  const webServer = ctx.webServer;
  if (webServer && typeof webServer.register === 'function') {
    const disposer = webServer.register({
      kind: 'prefix',
      path: '/dsh-ssh-api',
      handler: async (req, res) => {
        try {
          let body = '';
          for await (const chunk of req) body += chunk;
          let parsed = {};
          try { parsed = JSON.parse(body || '{}'); } catch (e) { parsed = {}; }
          const method = parsed.method;
          const fn = method ? handlers[method] : undefined;
          if (!fn) throw new Error('未知方法: ' + method);
          const value = await fn(parsed.args || {});
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, value }));
        } catch (e) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: String((e && e.message) || e) }));
        }
      },
    });
    ctx.effect(() => disposer, 'ssh-cloud-dev: /dsh-ssh-api route');
  }

  // ---- model tools ----
  function fmtExec(r) {
    let s = '退出码: ' + r.exitCode;
    if (r.timedOut) s += '（执行超时，已终止）';
    s += '\n--- 标准输出 ---\n' + String(r.stdout || '');
    s += '\n--- 标准错误 ---\n' + String(r.stderr || '');
    return s;
  }
  const tools = [
    {
      name: 'ssh_connect',
      description: '连接云端 SSH 服务器。连接后其他 ssh_* 工具才能使用。认证方式 auth: "key"（默认，需 key_path 指向本机私钥文件，如 C:\\Users\\you\\.ssh\\id_rsa）或 "password"（填 password）。project_dir 为服务器上的项目根目录。',
      params: {
        host: { type: 'string', required: true, description: '服务器地址，如 123.45.67.89 或 my-server.com' },
        user: { type: 'string', required: true, description: 'SSH 用户名' },
        port: { type: 'number', description: 'SSH 端口，默认 22' },
        auth: { type: 'string', description: '"key" 或 "password"，默认 key' },
        key_path: { type: 'string', description: '本机私钥文件路径' },
        password: { type: 'string', description: '密码认证时的密码' },
        project_dir: { type: 'string', description: '服务器上的项目根目录，默认 ~' },
      },
      run: async (a) => {
        const r = await doConnect(a || {});
        return r.ok ? ('SSH 已连接: ' + state.cfg.user + '@' + state.cfg.host + (r.whoami ? '（whoami: ' + r.whoami + '）' : '') + '，项目目录: ' + state.cfg.projectDir) : ('连接失败: ' + r.error);
      },
    },
    {
      name: 'ssh_status',
      description: '查看 SSH 连接状态（是否已连接、服务器、项目目录）。',
      params: {},
      run: async () => {
        if (!state.connected || !state.cfg) return '未连接。请先双击顶栏「代码模式」按钮选择服务器连接。';
        return '已连接: ' + state.cfg.user + '@' + state.cfg.host + ':' + state.cfg.port + '，项目目录: ' + state.cfg.projectDir;
      },
    },
    {
      name: 'ssh_exec',
      description: '在云端服务器上执行一条 shell 命令并返回输出（退出码/标准输出/标准错误）。支持任意命令：编译、运行测试、查看进程、安装依赖等。默认在项目目录下执行。',
      params: {
        command: { type: 'string', required: true, description: '要执行的 shell 命令' },
        cwd: { type: 'string', description: '命令工作目录（服务器路径），默认项目目录' },
        timeout_ms: { type: 'number', description: '超时毫秒数，默认 60000' },
      },
      run: async (a, exec) => {
        requireConn();
        const r = await sshRun(withCd(String(a.command || ''), a.cwd), { timeoutMs: Number(a.timeout_ms) || 60000, signal: exec && exec.signal });
        return fmtExec(r);
      },
    },
    {
      name: 'ssh_exec_bg',
      description: '在云端服务器后台启动一条命令（如长时间训练），立即返回 PID 和日志路径。之后用 ssh_proc_check 检查状态、ssh_read_file 读取日志、ssh_proc_kill 终止。',
      params: {
        command: { type: 'string', required: true, description: '要后台执行的命令' },
        cwd: { type: 'string', description: '工作目录，默认项目目录' },
        log_path: { type: 'string', description: '日志文件路径，默认 /tmp/dsh-bg-<随机>.log' },
      },
      run: async (a) => {
        requireConn();
        const r = await sshExecBg(String(a.command || ''), a.cwd, a.log_path);
        return r.pid ? ('已在后台启动，PID=' + r.pid + '，日志: ' + r.logPath + '（用 ssh_proc_check 检查状态，ssh_read_file 读日志，ssh_proc_kill 终止）') : ('启动失败: ' + r.error);
      },
    },
    {
      name: 'ssh_proc_check',
      description: '检查后台进程是否仍在运行。',
      params: { pid: { type: 'number', required: true, description: '进程 PID' } },
      run: async (a) => {
        requireConn();
        const r = await sshProcCheck(a.pid);
        return r.running ? ('进程 ' + a.pid + ' 正在运行') : ('进程 ' + a.pid + ' 已结束');
      },
    },
    {
      name: 'ssh_proc_kill',
      description: '终止后台进程（SIGTERM）。',
      params: { pid: { type: 'number', required: true, description: '进程 PID' } },
      run: async (a) => {
        requireConn();
        const r = await sshProcKill(a.pid);
        return r.ok ? ('已向进程 ' + a.pid + ' 发送终止信号') : '终止失败';
      },
    },
    {
      name: 'ssh_read_file',
      description: '读取云端服务器上的文本文件内容（UTF-8）。默认最多 1MB，可通过 max_bytes 调整（最大 8MB）。二进制文件会提示无法显示。',
      params: {
        path: { type: 'string', required: true, description: '服务器上的文件绝对路径' },
        max_bytes: { type: 'number', description: '最多读取字节数，默认 1048576' },
      },
      run: async (a) => {
        requireConn();
        const r = await sshReadFile(String(a.path || ''), a.maxBytes || a.max_bytes);
        if (r.error) return '读取失败: ' + r.error;
        if (r.binary) return '二进制文件（' + r.size + ' 字节），无法以文本显示';
        let s = '文件大小: ' + r.size + ' 字节';
        if (r.truncated) s += '（过大，仅显示前 ' + (Number(a.maxBytes || a.max_bytes) || 1048576) + ' 字节）';
        return s + '\n' + r.content;
      },
    },
    {
      name: 'ssh_write_file',
      description: '将文本内容整文件写入云端服务器（自动创建父目录）。用于修改代码/配置文件。注意：整文件覆盖写入，修改前建议先 ssh_read_file 读取原内容。',
      params: {
        path: { type: 'string', required: true, description: '服务器上的文件绝对路径' },
        content: { type: 'string', required: true, description: '文件完整内容（UTF-8 文本）' },
      },
      run: async (a) => {
        requireConn();
        const r = await sshWriteFile(String(a.path || ''), String(a.content || ''));
        return r.ok ? ('已写入 ' + a.path) : ('写入失败: ' + r.error);
      },
    },
    {
      name: 'ssh_list_dir',
      description: '列出云端服务器上目录的内容（含隐藏文件），返回类型与名称。',
      params: { path: { type: 'string', required: true, description: '服务器上的目录绝对路径' } },
      run: async (a) => {
        requireConn();
        const r = await sshListDir(String(a.path || ''));
        if (r.error) return '读取失败: ' + r.error;
        const lines = r.entries.map((e) => (e.type === 'dir' ? '[目录] ' : '[文件] ') + e.name + (e.type === 'file' && e.size ? ' (' + e.size + ' B)' : ''));
        return lines.length ? lines.join('\n') : '（空目录）';
      },
    },
    {
      name: 'ssh_mkdir',
      description: '在云端服务器上创建目录（含父目录）。',
      params: { path: { type: 'string', required: true, description: '服务器上的目录绝对路径' } },
      run: async (a) => {
        requireConn();
        const r = await sshMkdir(String(a.path || ''));
        return r.ok ? ('已创建目录 ' + a.path) : ('创建失败: ' + r.error);
      },
    },
    {
      name: 'ssh_delete',
      description: '删除云端服务器上的文件或目录（recursive=true 时递归删除目录）。危险操作，请谨慎。',
      params: {
        path: { type: 'string', required: true, description: '服务器上的路径' },
        recursive: { type: 'boolean', description: '删除目录时设为 true' },
      },
      run: async (a) => {
        requireConn();
        const r = await sshDelete(String(a.path || ''), !!a.recursive);
        return r.ok ? ('已删除 ' + a.path) : ('删除失败: ' + r.error);
      },
    },
  ];
  const toolsService = ctx.tools;
  if (toolsService && typeof toolsService.register === 'function') {
    for (const t of tools) {
      const definition = defineTool({
        name: t.name,
        description: t.description,
        parameters: t.params,
        output: { schema: { type: 'string' }, render: (a, v) => [{ type: 'text', text: String(v) }] },
        execute: async (args, exec) => {
          try { return await t.run(args || {}, exec); } catch (e) { return '错误: ' + String((e && e.message) || e); }
        },
      });
      const disposer = toolsService.register(definition);
      ctx.effect(() => disposer, 'ssh-cloud-dev: tool ' + t.name);
    }
  }

  // ---- system prompt ----
  const sp = ctx.systemPrompt;
  if (sp && typeof sp.section === 'function') {
    const disposer = sp.section({
      name: 'ssh-cloud-dev',
      order: 150,
      text: '## 代码模式：云端 SSH 开发（ssh_* 工具）\n用户在顶栏双击「代码模式」按钮（或点击左侧边栏底部的「⚡ 代码模式」）进入代码模式并连接云服务器后，你可用 ssh_* 系列工具直接操作服务器（连接由弹窗/面板建立）：\n- 先调用 ssh_status 确认连接；未连接时先 ssh_connect（需要 host、user，以及密钥路径或密码）。\n- 浏览代码：ssh_list_dir 列目录、ssh_read_file 读文件。\n- 修改代码：ssh_read_file 读取原内容后，用 ssh_write_file 整文件写回（自动建父目录）。\n- 运行与验证：ssh_exec 执行命令（默认在项目目录，可指定 cwd 和 timeout_ms）。\n- 训练等长任务：ssh_exec_bg 后台启动（返回 PID 与日志路径），ssh_proc_check 查状态，ssh_read_file 读日志尾部，ssh_proc_kill 终止。\n- 所有路径均为服务器上的路径；项目根目录见连接配置 project_dir。',
    });
    ctx.effect(() => disposer, 'ssh-cloud-dev: prompt section');
  }

  // terminal cleanup on disconnect-of-plugin
  ctx.on('dispose', () => {
    const t = term;
    term = null;
    if (t && t.handle) { try { t.handle.terminate(); } catch (e) {} }
  });
}
