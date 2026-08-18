// ssh-cloud-dev client half: 代码模式 UI（顶栏按钮 + 侧边栏入口 + 服务器选择弹窗 + 右侧文件/命令/终端/设置面板）。
// Communicates with the host half through POST /dsh-ssh-api/rpc (JSON RPC).
window.__ModuleLoader__.load({
  id: "ssh-cloud-dev",
  factory: (require) => {
    "use strict";
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    // Guard against double-loading (HMR / stale bundle coexistence): the first
    // loaded instance registers the UI; any later one becomes a no-op.
    if (typeof window !== "undefined" && window.__SSH_CLOUD_DEV_LOADED__) {
      exports.inject = [];
      exports.apply = function apply() {};
      return module.exports;
    }
    if (typeof window !== "undefined") window.__SSH_CLOUD_DEV_LOADED__ = true;
    const PLUGIN_VERSION = 'v1.8';

    const React = require("react");
    const h = React.createElement;

    // ---------- styles ----------
    function injectStyle(css) {
      if (typeof document === "undefined") return () => {};
      const tag = document.createElement("style");
      tag.setAttribute("data-plugin", "ssh-cloud-dev");
      tag.textContent = css;
      document.head.appendChild(tag);
      return () => { try { tag.remove(); } catch (e) {} };
    }

    const BASE_CSS = '.dsh-ssh-toggle{display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer}.dsh-ssh-toggle-on{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}.dsh-ssh-sidebar-btn{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;white-space:nowrap}.dsh-ssh-sidebar-btn:hover{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}.dsh-ssh-sidebar-btn-on{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}.dsh-ssh-panel{position:absolute;top:0;bottom:0;right:0;width:min(48vw,860px);z-index:15;pointer-events:auto;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-size:13px;border-left:1px solid var(--dsw-alias-border-l2);box-shadow:-6px 0 28px rgba(0,0,0,.14)}.dsh-ssh-panel-narrow{width:380px}.dsh-ssh-head{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}.dsh-ssh-dot{width:8px;height:8px;border-radius:50%;flex:none}.dsh-ssh-dot.ok{background:var(--dsw-alias-state-success-primary)}.dsh-ssh-dot.off{background:var(--dsw-alias-label-secondary);opacity:.5}.dsh-ssh-dot.busy{background:var(--dsw-alias-state-warn-primary)}.dsh-ssh-title{flex:1;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dsh-ssh-btn{padding:2px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer}.dsh-ssh-btn:hover{border-color:var(--dsw-alias-border-l2)}.dsh-ssh-btn:disabled{opacity:.5;cursor:default}.dsh-ssh-tabs{display:flex;gap:2px;padding:6px 8px 0;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}.dsh-ssh-tab{padding:4px 10px;border-radius:6px 6px 0 0;border:1px solid transparent;border-bottom:none;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;background:transparent}.dsh-ssh-tab-on{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}.dsh-ssh-body{flex:1;display:flex;flex-direction:column;overflow:hidden;min-height:0}.dsh-ssh-files{flex:1;display:flex;min-height:0}.dsh-ssh-tree{width:38%;min-width:150px;overflow:auto;border-right:1px solid var(--dsw-alias-border-l1);padding:6px 0;flex:none}.dsh-ssh-tree-row{display:flex;align-items:center;gap:4px;padding:2px 8px;cursor:pointer;white-space:nowrap;font-size:12px}.dsh-ssh-tree-row:hover{background:var(--dsw-alias-bg-layer-1)}.dsh-ssh-tree-row.sel{background:var(--dsw-alias-bg-layer-2)}.dsh-ssh-tree-children{padding-left:12px}.dsh-ssh-arrow{width:12px;flex:none;color:var(--dsw-alias-label-secondary)}.dsh-ssh-editor{flex:1;display:flex;flex-direction:column;min-width:0}.dsh-ssh-editor-tabs{display:flex;overflow-x:auto;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}.dsh-ssh-editor-tab{display:flex;align-items:center;gap:4px;padding:3px 8px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;border-right:1px solid var(--dsw-alias-border-l1)}.dsh-ssh-editor-tab.on{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}.dsh-ssh-dirty{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-warn-primary);flex:none}.dsh-ssh-editor-bar{display:flex;align-items:center;gap:8px;padding:4px 10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-secondary);flex:none}.dsh-ssh-editor-bar .sp{flex:1}.dsh-ssh-empty{padding:16px;color:var(--dsw-alias-label-secondary);font-size:12px}.dsh-ssh-cmd{flex:1;display:flex;flex-direction:column;min-height:0;padding:8px;gap:6px}.dsh-ssh-cmd .row{display:flex;gap:6px;align-items:center}.dsh-ssh-cmd .row .grow{flex:1}.dsh-ssh-cmd input[type=text],.dsh-ssh-cmd input[type=number],.dsh-ssh-cmd input[type=password]{width:100%;box-sizing:border-box;padding:5px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px}.dsh-ssh-cmd select{width:100%;box-sizing:border-box;padding:5px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px}.dsh-ssh-out{flex:1;overflow:auto;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:8px;font-family:ui-monospace,Consolas,"Courier New",monospace;font-size:12px;white-space:pre-wrap;word-break:break-all}.dsh-ssh-out .err{color:var(--dsw-alias-state-error-primary)}.dsh-ssh-out .info{color:var(--dsw-alias-label-secondary)}.dsh-ssh-settings{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}.dsh-ssh-field label{display:block;font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:2px}.dsh-ssh-field input{width:100%;box-sizing:border-box;padding:5px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px}.dsh-ssh-field select{width:100%;box-sizing:border-box;padding:5px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px}.dsh-ssh-msg{font-size:12px;white-space:pre-wrap;word-break:break-all}.dsh-ssh-msg.err{color:var(--dsw-alias-state-error-primary)}.dsh-ssh-msg.ok{color:var(--dsw-alias-state-success-primary)}.dsh-ssh-status{flex:none;display:flex;gap:6px;align-items:center;padding:4px 10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-secondary)}.dsh-ssh-toolbar{display:flex;gap:6px;align-items:center;padding:4px 8px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}.dsh-ssh-toolbar .sp{flex:1}.dsh-ssh-newrow{display:flex;gap:6px;padding:4px 8px;align-items:center}.dsh-ssh-newrow input{flex:1}.dsh-ssh-mask{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:60;pointer-events:auto}.dsh-ssh-picker{width:min(580px,92vw);max-height:82vh;overflow:auto;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 8px 40px rgba(0,0,0,.25)}.dsh-ssh-picker h3{margin:0;font-size:15px}.dsh-ssh-picker .sub{font-size:11px;color:var(--dsw-alias-label-secondary)}.dsh-ssh-server{border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:8px 10px;cursor:pointer;background:var(--dsw-alias-bg-layer-1);text-align:left}.dsh-ssh-server:hover{border-color:var(--dsw-alias-brand-primary)}.dsh-ssh-server .alias{font-weight:600;font-size:13px}.dsh-ssh-server .meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px;word-break:break-all}.dsh-ssh-term{flex:1;display:flex;flex-direction:column;min-height:0;padding:8px;gap:6px}.dsh-ssh-term .row{display:flex;gap:6px;align-items:center}.dsh-ssh-term .sp{flex:1}.dsh-ssh-term-out{flex:1;overflow:auto;margin:0;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:8px;font-family:ui-monospace,Consolas,"Courier New",monospace;font-size:12px;line-height:1.45;white-space:pre-wrap;word-break:break-all}.dsh-ssh-term-in{width:100%;box-sizing:border-box;padding:5px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px}';
    // VSCode Dark+ style layer: file tree + code editor
    const VSC_CSS = '/* VSCode Dark+ (tree + editor) */' +
      '.dsh-ssh-tree{background:#252526;border-right:1px solid #3c3c3c;width:40%;min-width:170px;padding:4px 0;font-family:Consolas,\'Courier New\',monospace}' +
      '.dsh-ssh-tree-row{color:#cccccc;font-size:12.5px;height:22px;line-height:22px;padding:0 8px;gap:5px}' +
      '.dsh-ssh-tree-row:hover{background:#2a2d2e}' +
      '.dsh-ssh-tree-row.sel{background:#094771;color:#ffffff}' +
      '.dsh-ssh-arrow{width:14px;font-size:10px;color:#9d9d9d;text-align:center;flex:none}' +
      '.dsh-ssh-editor{background:#1e1e1e;font-family:Consolas,\'Courier New\',monospace}' +
      '.dsh-ssh-editor-tabs{background:#252526;border-bottom:1px solid #3c3c3c;font-size:12px}' +
      '.dsh-ssh-editor-tab{background:#2d2d2d;color:#969696;border-right:1px solid #3c3c3c;padding:5px 10px;position:relative;border-top:1px solid #3c3c3c}' +
      '.dsh-ssh-editor-tab.on{background:#1e1e1e;color:#ffffff;border-top:1px solid #007acc}' +
      '.dsh-ssh-editor-tab .x{color:#969696}.dsh-ssh-editor-tab .x:hover{color:#ffffff}' +
      '.dsh-ssh-dirty{background:#cca700}' +
      '.dsh-ssh-editor-bar{background:#007acc;color:#ffffff;border-top:none;font-size:11px;padding:3px 10px}' +
      '.dsh-ssh-edit{position:relative;flex:1;display:flex;min-height:0;background:#1e1e1e}' +
      '.dsh-ssh-linenums{flex:none;padding:8px 8px 8px 0;min-width:44px;text-align:right;color:#858585;background:#1e1e1e;border-right:1px solid #3c3c3c;overflow:hidden;font-family:Consolas,\'Courier New\',monospace;font-size:13px;line-height:20px;white-space:pre;user-select:none}' +
      '.dsh-ssh-codewrap{position:relative;flex:1;overflow:hidden}' +
      '.dsh-ssh-codehl{position:absolute;top:0;left:0;right:0;bottom:0;margin:0;padding:8px 12px;overflow:hidden;color:#d4d4d4;font-family:Consolas,\'Courier New\',monospace;font-size:13px;line-height:20px;white-space:pre;tab-size:4}' +
      '.dsh-ssh-codearea{position:absolute;top:0;left:0;right:0;bottom:0;margin:0;padding:8px 12px;border:none;outline:none;background:transparent;color:transparent;caret-color:#aeafad;font-family:Consolas,\'Courier New\',monospace;font-size:13px;line-height:20px;white-space:pre;overflow:auto;resize:none;tab-size:4;z-index:1}' +
      '.dsh-ssh-codearea::selection{background:#264f78;color:#ffffff}' +
      '.dsh-ssh-edit ::-webkit-scrollbar{width:10px;height:10px}' +
      '.dsh-ssh-edit ::-webkit-scrollbar-thumb{background:#424242}' +
      '.dsh-ssh-edit ::-webkit-scrollbar-thumb:hover{background:#4f4f4f}' +
      '.dsh-ssh-edit ::-webkit-scrollbar-corner{background:transparent}' +
      '.dsh-ssh-tok-k{color:#569cd6}.dsh-ssh-tok-s{color:#ce9178}.dsh-ssh-tok-c{color:#6a9955}.dsh-ssh-tok-n{color:#b5cea8}.dsh-ssh-tok-f{color:#dcdcaa}.dsh-ssh-tok-t{color:#4ec9b0}.dsh-ssh-tok-v{color:#9cdcfe}' +
      '.dsh-ssh-menu{position:fixed;z-index:80;min-width:150px;background:#252526;border:1px solid #454545;border-radius:4px;padding:4px 0;box-shadow:0 4px 16px rgba(0,0,0,.4);font-family:Consolas,\'Courier New\',monospace;font-size:12.5px;color:#cccccc;user-select:none}' +
      '.dsh-ssh-menu-item{padding:4px 14px;cursor:pointer;white-space:nowrap}' +
      '.dsh-ssh-menu-item:hover{background:#094771;color:#ffffff}' +
      '.dsh-ssh-menu-sep{height:1px;background:#3c3c3c;margin:4px 0}' +
      '.dsh-ssh-menu-item.danger{color:#f48771}.dsh-ssh-menu-item.danger:hover{background:#5a1d1d;color:#ffffff}' +
      '.dsh-ssh-resizer{position:absolute;left:-4px;top:0;bottom:0;width:8px;cursor:col-resize;z-index:5;pointer-events:auto}' +
      '.dsh-ssh-resizer:hover{background:rgba(0,122,204,.3)}' +
      '.dsh-ssh-edit textarea.dsh-ssh-codearea{color:transparent!important;padding:8px 12px!important;font-size:13px!important;line-height:20px!important;font-family:Consolas,\'Courier New\',monospace!important;tab-size:4!important;white-space:pre!important;caret-color:#aeafad!important;width:auto!important;flex:none!important;min-height:0!important}' +
      '.dsh-ssh-panel{background:rgba(30,30,30,.62)}' +
      '.dsh-ssh-tree{background:rgba(37,37,38,.5)}' +
      '.dsh-ssh-tree-row:hover{background:rgba(255,255,255,.07)}' +
      '.dsh-ssh-tree-row.sel{background:rgba(9,71,113,.75)}' +
      '.dsh-ssh-editor{background:transparent}' +
      '.dsh-ssh-edit{background:transparent}' +
      '.dsh-ssh-linenums{background:transparent;border-right-color:rgba(60,60,60,.55)}' +
      '.dsh-ssh-codehl{background:transparent}' +
      '.dsh-ssh-editor-tabs{background:rgba(37,37,38,.5)}' +
      '.dsh-ssh-editor-tab{background:transparent}' +
      '.dsh-ssh-editor-tab.on{background:rgba(30,30,30,.55)}' +
      '.dsh-ssh-head{background:rgba(37,37,38,.45)}' +
      '.dsh-ssh-codewrap{position:relative;flex:1;overflow:auto;background:transparent}' +
      '.dsh-ssh-codehl{min-height:100%;box-sizing:border-box;position:static;margin:0;padding:8px 12px;outline:none;color:#d4d4d4;font-family:Consolas,\'Courier New\',monospace;font-size:13px;line-height:20px;white-space:pre;tab-size:4;overflow-wrap:normal;word-break:normal;background:transparent}' +
      '.dsh-ssh-codehl:focus{outline:none}' +
      '.dsh-ssh-codehl ::selection{background:#264f78;color:#ffffff}' +
      '.dsh-ssh-codehl ::-webkit-scrollbar{width:10px;height:10px}' +
      '.dsh-ssh-codehl ::-webkit-scrollbar-thumb{background:#424242}' +
      '.dsh-ssh-codehl ::-webkit-scrollbar-thumb:hover{background:#4f4f4f}' +
      '.dsh-ssh-codehl ::-webkit-scrollbar-corner{background:transparent}' +
      '.dsh-ssh-term-out{background:rgba(0,0,0,.6);border:1px solid rgba(60,60,60,.5);color:#cccccc;font-family:Consolas,\'Courier New\',monospace;font-size:12.5px;line-height:1.45;cursor:text}' +
      '.dsh-ssh-term-in{background:rgba(0,0,0,.6);border:1px solid rgba(60,60,60,.5);color:#cccccc;font-family:Consolas,\'Courier New\',monospace;font-size:12.5px}';
    const FRAME_PAD_CSS = '.pI_x6G_frame{grid-template-columns:280px minmax(0,1fr) 0px!important;padding-right:';
    // ^ completed with width + '!important}'

    // ---------- VSCode-style code highlighting & icons ----------
    function escapeHtml(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function langOf(name) {
      const m = /\.([A-Za-z0-9]+)$/.exec(String(name));
      const ext = m ? m[1].toLowerCase() : '';
      if (/^dockerfile$/i.test(String(name))) return 'docker';
      const map = {
        py: 'python', js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
        ts: 'typescript', tsx: 'typescript', c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp',
        java: 'java', go: 'go', rs: 'rust', sh: 'shell', bash: 'shell', zsh: 'shell',
        json: 'json', yaml: 'yaml', yml: 'yaml', md: 'markdown', html: 'html', htm: 'html',
        xml: 'xml', css: 'css', vue: 'html', sql: 'sql', txt: 'text', log: 'text',
        ini: 'ini', cfg: 'ini', toml: 'ini', conf: 'ini', pyproject: 'ini',
      };
      return map[ext] || 'text';
    }
    function keywordsFor(lang) {
      switch (lang) {
        case 'python': return new Set('def return if elif else for while in not and or import from as class try except finally with lambda pass break continue None True False global nonlocal raise yield assert del is async await self'.split(' '));
        case 'javascript': case 'typescript': return new Set('function return if else for while do switch case break continue var let const new class extends super this typeof instanceof in of not and or null undefined true false try catch finally throw async await yield import export default static get set interface type enum implements private public protected readonly namespace declare module keyof infer'.split(' '));
        case 'c': case 'cpp': return new Set('int char float double void return if else for while do switch case break continue struct union enum typedef static extern const register volatile signed unsigned short long sizeof NULL true false new delete class public private protected virtual override using namespace template typename this try catch throw nullptr'.split(' '));
        case 'java': return new Set('public private protected static final void int long float double boolean char byte short return if else for while do switch case break continue class interface extends implements new this super null true false try catch finally throw throws import package abstract synchronized volatile transient native enum'.split(' '));
        case 'go': return new Set('func return if else for range switch case break continue var const type struct interface map chan go defer select package import true false nil error string int float64 bool make len cap new panic recover'.split(' '));
        case 'rust': return new Set('fn return if else for while loop match let mut const static struct enum trait impl pub use mod crate self super true false break continue async await move ref type where unsafe extern macro_rules'.split(' '));
        case 'shell': return new Set('if then else elif fi for while do done case esac function return echo export local set unset read cd exit sudo source shift trap test true false'.split(' '));
        case 'json': return new Set('true false null');
        case 'yaml': return new Set('true false null yes no on off');
        case 'docker': return new Set('FROM RUN CMD ENTRYPOINT COPY ADD ENV EXPOSE VOLUME WORKDIR USER LABEL ARG ONBUILD STOPSIGNAL HEALTHCHECK SHELL'.split(' '));
        case 'ini': return new Set('true false none on off');
        default: return new Set();
      }
    }
    function highlight(code, lang) {
      if (code.length > 300000) return escapeHtml(code);
      const kws = keywordsFor(lang);
      const hashComment = lang === 'python' || lang === 'shell' || lang === 'yaml' || lang === 'ini' || lang === 'docker' || lang === 'sql';
      const blockComment = lang === 'javascript' || lang === 'typescript' || lang === 'c' || lang === 'cpp' || lang === 'java' || lang === 'go' || lang === 'rust' || lang === 'css';
      const pattern = [
        hashComment ? '(?<hash>#[^\\n]*)' : '',
        blockComment ? '(?<block>\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)' : '',
        '(?<str>\'(?:\\\\.|[^\'\\\\\\n])*\'|"(?:\\\\.|[^"\\\\\\n])*"|`(?:\\\\.|[^`\\\\])*`)',
        '(?<num>\\b0[xX][0-9a-fA-F]+\\b|\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b)',
        '(?<id>[A-Za-z_$][\\w$]*)',
        '(?<other>\\s+|.)',
      ].filter(Boolean).join('|');
      const re = new RegExp(pattern, 'g');
      let html = '';
      let last = 0;
      let m;
      while ((m = re.exec(code))) {
        const i = m.index;
        if (i > last) html += escapeHtml(code.slice(last, i));
        last = re.lastIndex;
        const g = m.groups || {};
        if (g.hash !== undefined) html += '<span class="dsh-ssh-tok-c">' + escapeHtml(g.hash) + '</span>';
        else if (g.block !== undefined) html += '<span class="dsh-ssh-tok-c">' + escapeHtml(g.block) + '</span>';
        else if (g.str !== undefined) html += '<span class="dsh-ssh-tok-s">' + escapeHtml(g.str) + '</span>';
        else if (g.num !== undefined) html += '<span class="dsh-ssh-tok-n">' + escapeHtml(g.num) + '</span>';
        else if (g.id !== undefined) {
          if (kws.has(g.id)) html += '<span class="dsh-ssh-tok-k">' + escapeHtml(g.id) + '</span>';
          else if (/^[A-Z]/.test(g.id)) html += '<span class="dsh-ssh-tok-t">' + escapeHtml(g.id) + '</span>';
          else if (/^\s*\(/.test(code.slice(re.lastIndex))) html += '<span class="dsh-ssh-tok-f">' + escapeHtml(g.id) + '</span>';
          else html += '<span class="dsh-ssh-tok-v">' + escapeHtml(g.id) + '</span>';
        }
        else html += escapeHtml(g.other !== undefined ? g.other : m[0]);
      }
      if (last < code.length) html += escapeHtml(code.slice(last));
      return html;
    }
    function IconFolder(open) {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', style: { flex: 'none', fill: open ? '#e2bb7d' : '#dcb67a' } },
        h('path', { d: 'M1.5 3.2h4l1.6 2h7.4a1 1 0 0 1 1 1v6.3a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V4.2a1 1 0 0 1 1-1z' }),
      );
    }
    function IconFile() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', style: { flex: 'none', fill: '#c5c5c5' } },
        h('path', { d: 'M3.2 1.5h6.1l3.2 3.2v9.8a1 1 0 0 1-1 1H3.2a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z' }),
      );
    }
    function IconLink() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', style: { flex: 'none', fill: '#75beff' } },
        h('path', { d: 'M6 4.5h4A3.5 3.5 0 0 1 6.5 12H5v-1.5h1.5A2 2 0 0 0 8.5 6.5v-2H6zM3.5 11.5H5v-2H3.5A2 2 0 0 1 5 6h.5V4.5H5A3.5 3.5 0 0 0 5 11.5h1.5z' }),
      );
    }

    // ---------- RPC ----------
    async function rpc(method, args) {
      const res = await fetch('/dsh-ssh-api/rpc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, args: args || {} }),
      });
      const data = await res.json();
      if (data && data.ok) return data.value;
      throw new Error((data && data.error) || 'RPC 失败: ' + method);
    }

    // ---------- shared store ----------
    const store = { open: false, version: 0, subs: [], pickerOpen: false };
    function bump() {
      store.version += 1;
      for (const f of store.subs.slice()) { try { f(store.version); } catch (e) {} }
    }
    function useStore() {
      const [v, setV] = React.useState(store.version);
      React.useEffect(() => {
        store.subs.push(setV);
        return () => { const i = store.subs.indexOf(setV); if (i >= 0) store.subs.splice(i, 1); };
      }, []);
      return v;
    }

    // ---------- actions ----------
    function exitCodeMode() {
      rpc('disconnect', {}).catch(() => {});
      store.open = false;
      store.pickerOpen = false;
      bump();
    }
    function enterPicker() {
      store.pickerOpen = true;
      bump();
    }

    // ---------- components ----------
    function ToggleButton() {
      useStore();
      const pendingRef = React.useRef(null);
      const codeMode = store.open;
      function cancel() {
        if (pendingRef.current) { try { clearTimeout(pendingRef.current); } catch (e) {} pendingRef.current = null; }
      }
      function onDouble() {
        cancel();
        if (store.open) exitCodeMode();
        else enterPicker();
      }
      function handleClick() {
        if (pendingRef.current) { cancel(); return; }
        pendingRef.current = setTimeout(() => { pendingRef.current = null; }, 300);
      }
      return h('button', {
        className: 'dsh-ssh-toggle' + (codeMode ? ' dsh-ssh-toggle-on' : ''),
        title: codeMode ? '代码模式中：双击退出并断开服务器' : '双击进入代码模式：选择云服务器并打开双栏界面',
        onClick: handleClick,
        onDoubleClick: onDouble,
      }, codeMode ? '退出代码模式' : '代码模式');
    }

    function SidebarToggle() {
      useStore();
      const codeMode = store.open;
      return h('button', {
        className: 'dsh-ssh-sidebar-btn' + (codeMode ? ' dsh-ssh-sidebar-btn-on' : ''),
        title: codeMode ? '退出代码模式（断开云服务器）' : '进入代码模式（选择云服务器）',
        onClick: () => { if (store.open) exitCodeMode(); else enterPicker(); },
      }, codeMode ? '⚡ 代码模式中' : '⚡ 代码模式');
    }

    function SshPicker() {
      useStore();
      const [servers, setServers] = React.useState(null);
      const [error, setError] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [msg, setMsg] = React.useState(null);
      const [manual, setManual] = React.useState(false);
      const open = store.pickerOpen;
      function load() {
        setServers(null);
        setError(null);
        rpc('list-ssh-servers', {}).then((res) => {
          setServers((res && res.servers) || []);
          if (res && res.error) setError(res.error);
        }).catch((e) => { setServers([]); setError(String((e && e.message) || e)); });
      }
      React.useEffect(() => { if (open) load(); }, [open]);
      if (!open) return null;
      function connectTo(s) {
        if (!s.user) { setMsg('该配置缺少 User 字段，请在 VSCode SSH config 中补充后刷新，或使用「手动连接」'); return; }
        setBusy(true);
        setMsg(null);
        rpc('connect', { host: s.hostName, user: s.user, port: s.port || 22, auth: 'key', keyPath: s.identityFile || '', projectDir: '~' }).then((res) => {
          setBusy(false);
          if (res && res.ok) {
            store.pickerOpen = false;
            store.open = true;
            bump();
          } else setMsg((res && res.error) || '连接失败');
        }).catch((e) => { setBusy(false); setMsg(String((e && e.message) || e)); });
      }
      const body = servers === null
        ? h('div', { className: 'dsh-ssh-msg' }, '正在读取 VSCode SSH config…')
        : servers.length === 0
          ? h('div', { className: 'dsh-ssh-msg' }, error || '未在 SSH config 中找到可用服务器')
          : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } }, servers.map((s) =>
              h('button', { key: s.alias, className: 'dsh-ssh-server', disabled: busy, onClick: () => connectTo(s) },
                h('div', { className: 'alias' }, s.alias),
                h('div', { className: 'meta' }, (s.user || '(未配置User)') + '@' + s.hostName + ':' + (s.port || 22) + (s.identityFile ? '  密钥: ' + s.identityFile : '')),
              )
            ));
      return h('div', { className: 'dsh-ssh-mask', onClick: () => { store.pickerOpen = false; bump(); } },
        h('div', { className: 'dsh-ssh-picker', onClick: (e) => e.stopPropagation() },
          h('h3', null, '选择要连接的云服务器'),
          h('div', { className: 'sub' }, '以下服务器来自本机 VSCode 的 SSH config（点击即连接，密钥认证）'),
          body,
          error && servers && servers.length ? h('div', { className: 'dsh-ssh-msg err' }, error) : null,
          msg ? h('div', { className: 'dsh-ssh-msg ' + (msg.indexOf('成功') >= 0 ? 'ok' : 'err') }, msg) : null,
          h('div', { style: { display: 'flex', gap: 6 } },
            h('button', { className: 'dsh-ssh-btn', onClick: load }, '刷新列表'),
            h('button', { className: 'dsh-ssh-btn', onClick: () => setManual(!manual) }, manual ? '收起手动连接' : '手动连接…'),
            h('span', { className: 'sp', style: { flex: 1 } }),
            h('button', { className: 'dsh-ssh-btn', onClick: () => { store.pickerOpen = false; bump(); } }, '取消'),
          ),
          manual ? h(ManualForm, { onDone: () => { store.pickerOpen = false; store.open = true; bump(); } }) : null,
        ),
      );
    }

    function ManualForm(props) {
      const [host, setHost] = React.useState('');
      const [port, setPort] = React.useState('22');
      const [user, setUser] = React.useState('');
      const [auth, setAuth] = React.useState('key');
      const [keyPath, setKeyPath] = React.useState('');
      const [password, setPassword] = React.useState('');
      const [projectDir, setProjectDir] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [msg, setMsg] = React.useState(null);
      function connect() {
        setBusy(true);
        setMsg(null);
        rpc('connect', { host: host.trim(), port: Number(port) || 22, user: user.trim(), auth, keyPath: keyPath.trim(), password, projectDir: projectDir.trim() || '~' }).then((res) => {
          setBusy(false);
          if (res && res.ok) props.onDone();
          else setMsg((res && res.error) || '连接失败');
        }).catch((e) => { setBusy(false); setMsg(String((e && e.message) || e)); });
      }
      const field = (label, child) => h('div', { className: 'dsh-ssh-field' }, h('label', null, label), child);
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--dsw-alias-border-l1)', paddingTop: 10 } },
        field('主机地址', h('input', { type: 'text', placeholder: '如 123.45.67.89', value: host, onChange: (e) => setHost(e.target.value) })),
        h('div', { style: { display: 'flex', gap: 6 } },
          h('div', { className: 'dsh-ssh-field', style: { flex: 1 } }, h('label', null, '端口'), h('input', { type: 'text', value: port, onChange: (e) => setPort(e.target.value) })),
          h('div', { className: 'dsh-ssh-field', style: { flex: 2 } }, h('label', null, '用户名'), h('input', { type: 'text', placeholder: '如 root', value: user, onChange: (e) => setUser(e.target.value) })),
        ),
        field('认证方式', h('select', { value: auth, onChange: (e) => setAuth(e.target.value) },
          h('option', { value: 'key' }, '密钥文件（推荐）'),
          h('option', { value: 'password' }, '密码'),
        )),
        auth === 'key' ? field('私钥路径（本机）', h('input', { type: 'text', placeholder: '如 C:\\Users\\you\\.ssh\\id_rsa', value: keyPath, onChange: (e) => setKeyPath(e.target.value) })) : null,
        auth === 'password' ? field('密码', h('input', { type: 'password', value: password, onChange: (e) => setPassword(e.target.value) })) : null,
        field('项目目录（服务器）', h('input', { type: 'text', placeholder: '如 /home/user/project 或 ~', value: projectDir, onChange: (e) => setProjectDir(e.target.value) })),
        h('div', { style: { display: 'flex', gap: 6 } },
          h('button', { className: 'dsh-ssh-btn', disabled: busy, onClick: connect }, '连接'),
          msg ? h('span', { className: 'dsh-ssh-msg err', style: { alignSelf: 'center' } }, msg) : null,
        ),
      );
    }

    // Render ANSI escape sequences as colored HTML (VSCode-terminal style).
    function ansiToHtml(s) {
      const fgColors = { 30: '#000000', 31: '#cd3131', 32: '#0dbc79', 33: '#e5e510', 34: '#2472c8', 35: '#bc3fbc', 36: '#11a8cd', 37: '#e5e5e5', 90: '#666666', 91: '#f14c4c', 92: '#23d18b', 93: '#f5f543', 94: '#3b8eea', 95: '#d670d6', 96: '#29b8db', 97: '#ffffff' };
      const bgColors = { 40: '#000000', 41: '#cd3131', 42: '#0dbc79', 43: '#e5e510', 44: '#2472c8', 45: '#bc3fbc', 46: '#11a8cd', 47: '#e5e5e5', 100: '#666666', 101: '#f14c4c', 102: '#23d18b', 103: '#f5f543', 104: '#3b8eea', 105: '#d670d6', 106: '#29b8db', 107: '#ffffff' };
      let html = '';
      let fg = null;
      let bg = null;
      let bold = false;
      let inSpan = false;
      function closeSpan() { if (inSpan) { html += '</span>'; inSpan = false; } }
      function openSpan() {
        const st = [];
        if (bold) st.push('font-weight:600');
        if (fg) st.push('color:' + fg);
        if (bg) st.push('background:' + bg);
        if (st.length) { html += '<span style="' + st.join(';') + '">'; inSpan = true; }
      }
      const re = /\x1b\[([0-9;?]*)([ -/]*)([@-~])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|([\s\S])/g;
      let m;
      while ((m = re.exec(String(s)))) {
        if (m[4] !== undefined) { html += escapeHtml(m[4]); continue; }
        const cmd = m[3] || '';
        if (cmd === 'm') {
          const params = m[1] ? m[1].split(';') : ['0'];
          for (let i = 0; i < params.length; i++) {
            const code = params[i] === '' ? 0 : Number(params[i]);
            if (code === 0) { fg = null; bg = null; bold = false; }
            else if (code === 1) { bold = true; }
            else if (code === 22) { bold = false; }
            else if (code >= 30 && code <= 37) { fg = fgColors[String(code)]; }
            else if (code >= 90 && code <= 97) { fg = fgColors[String(code)]; }
            else if (code === 39) { fg = null; }
            else if (code >= 40 && code <= 47) { bg = bgColors[String(code)]; }
            else if (code >= 100 && code <= 107) { bg = bgColors[String(code)]; }
            else if (code === 49) { bg = null; }
            else if (code === 38 && params[i + 1] === '5') { const n = Number(params[i + 2]); fg = '#' + ('00000' + (n % 256).toString(16)).slice(-6); i += 2; }
            else if (code === 38 && params[i + 1] === '2') { const r = Number(params[i + 2]), g = Number(params[i + 3]), b = Number(params[i + 4]); fg = '#' + ((1 << 24) + ((r & 255) << 16) + ((g & 255) << 8) + (b & 255)).toString(16).slice(1); i += 4; }
          }
          closeSpan();
          openSpan();
        }
        // other CSI sequences (cursor movement etc.) are ignored
      }
      closeSpan();
      return html;
    }

    function TermPane(props) {
      const conn = props.conn;
      const [out, setOut] = React.useState('');
      const [active, setActive] = React.useState(false);
      const [status, setStatus] = React.useState('未启动');
      const [input, setInput] = React.useState('');
      const preRef = React.useRef(null);
      const inRef = React.useRef(null);
      React.useEffect(() => {
        if (!conn || !conn.connected) { setStatus('未连接'); setActive(false); return; }
        let stopped = false;
        rpc('term-start', {}).then((res) => {
          if (stopped) return;
          if (res && res.ok) { setActive(true); setStatus('已连接'); }
          else { setActive(false); setStatus('启动失败: ' + ((res && res.error) || '未知错误')); }
        }).catch((e) => { if (!stopped) { setActive(false); setStatus(String((e && e.message) || e)); } });
        const iv = setInterval(() => {
          rpc('term-read', {}).then((res) => {
            if (!res) return;
            if (!res.active) { setActive(false); setStatus('会话已退出'); }
            if (res.text) {
              const parts = String(res.text).split('\x1b[2J');
              setOut((o) => {
                let base = o;
                for (let i = 0; i < parts.length; i++) {
                  if (i > 0) base = '';
                  base += parts[i];
                }
                return base.slice(-400000);
              });
            }
          }).catch(() => {});
        }, 500);
        return () => { stopped = true; clearInterval(iv); };
      }, [conn && conn.connected]);
      React.useEffect(() => { const el = preRef.current; if (el) el.scrollTop = el.scrollHeight; }, [out]);
      function send(t) {
        if (!active) return;
        rpc('term-write', { text: t }).then((res) => { if (!(res && res.ok)) setStatus('写入失败'); }).catch((e) => setStatus(String((e && e.message) || e)));
      }
      function clearTerm() { setOut(''); rpc('term-clear', {}).catch(() => {}); }
      function restart() {
        setOut(''); setStatus('重启中…'); setActive(false);
        rpc('term-kill', {}).then(() => rpc('term-start', {})).then((res) => {
          if (res && res.ok) { setActive(true); setStatus('已连接'); }
          else { setActive(false); setStatus('启动失败: ' + ((res && res.error) || '')); }
        }).catch((e) => setStatus(String((e && e.message) || e)));
      }
      function onKey(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          const text = input.replace(/\n/g, '\r');
          setInput('');
          send(text.length ? text + '\r' : '\r');
          return;
        }
        if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); send('\x03'); return; }
        if (e.key === 'Tab') { e.preventDefault(); send('\t'); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); send('\x1b[A'); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); send('\x1b[B'); return; }
      }
      const termHtml = ansiToHtml(out);
      return h('div', { className: 'dsh-ssh-term' },
        h('div', { className: 'row' },
          h('span', { className: 'dsh-ssh-dot ' + (active ? 'ok' : 'off') }),
          h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, 'Linux 终端 · ' + status),
          h('span', { className: 'sp' }),
          h('button', { className: 'dsh-ssh-btn', onClick: clearTerm }, '清屏'),
          h('button', { className: 'dsh-ssh-btn', onClick: restart }, '重启'),
          h('button', { className: 'dsh-ssh-btn', title: '发送 Ctrl+C 中断', onClick: () => send('\x03') }, '⌃C'),
          h('button', { className: 'dsh-ssh-btn', title: '发送 Tab 补全', onClick: () => send('\t') }, '⇥'),
          h('button', { className: 'dsh-ssh-btn', title: '上一条命令', onClick: () => send('\x1b[A') }, '↑'),
        ),
        h('pre', { ref: preRef, className: 'dsh-ssh-term-out', onClick: () => { if (inRef.current) inRef.current.focus(); }, dangerouslySetInnerHTML: { __html: termHtml } }),
        h('textarea', {
          ref: inRef,
          className: 'dsh-ssh-term-in',
          rows: 1,
          style: { resize: 'none' },
          placeholder: active ? '输入命令，回车执行；Shift+Enter 换行；Ctrl+C 中断；↑↓ 历史；Tab 补全' : '终端未连接',
          value: input,
          disabled: !active,
          onChange: (e) => setInput(e.target.value),
          onKeyDown: onKey,
        }),
      );
    }

    function CmdPane() {
      const [cmd, setCmd] = React.useState('');
      const [cwd, setCwd] = React.useState('');
      const [timeoutMs, setTimeoutMs] = React.useState('120000');
      const [bg, setBg] = React.useState(false);
      const [logPath, setLogPath] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [out, setOut] = React.useState([]);
      const [proc, setProc] = React.useState(null);
      function append(kind, text) { setOut((o) => o.concat([{ kind, text }]).slice(-500)); }
      function clearOut() { setOut([]); }
      function run() {
        if (!cmd.trim() || busy) return;
        if (bg) {
          setBusy(true);
          rpc('exec-bg', { command: cmd, cwd: cwd.trim() || null, logPath: logPath.trim() || null }).then((res) => {
            setBusy(false);
            if (res && res.pid) { setProc({ pid: res.pid, logPath: res.logPath }); append('info', '后台启动 PID=' + res.pid + '\n日志: ' + res.logPath); }
            else append('err', '启动失败: ' + ((res && res.error) || '未知错误'));
          }).catch((e) => { setBusy(false); append('err', String((e && e.message) || e)); });
        } else {
          setBusy(true);
          append('info', '$ ' + cmd);
          rpc('exec', { command: cmd, cwd: cwd.trim() || null, timeoutMs: Number(timeoutMs) || 120000 }).then((res) => {
            setBusy(false);
            if (res && res.stdout) append('out', res.stdout);
            if (res && res.stderr) append('err', res.stderr);
            append('info', '退出码 ' + (res ? res.exitCode : '?') + (res && res.timedOut ? '（超时，已终止）' : ''));
          }).catch((e) => { setBusy(false); append('err', String((e && e.message) || e)); });
        }
      }
      function checkProc() { if (!proc) return; rpc('proc-check', { pid: proc.pid }).then((res) => append('info', 'PID ' + proc.pid + (res && res.running ? ' 正在运行' : ' 已结束'))).catch((e) => append('err', String((e && e.message) || e))); }
      function killProc() { if (!proc) return; rpc('proc-kill', { pid: proc.pid }).then(() => append('info', '已向 PID ' + proc.pid + ' 发送终止信号')).catch((e) => append('err', String((e && e.message) || e))); }
      function readLog() { if (!proc) return; rpc('read-file', { path: proc.logPath, maxBytes: 262144 }).then((res) => append('out', (res && res.content) || ((res && res.error) || '日志为空'))).catch((e) => append('err', String((e && e.message) || e))); }
      const onKey = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); };
      return h('div', { className: 'dsh-ssh-cmd' },
        h('div', { className: 'row' },
          h('input', { type: 'text', placeholder: '输入命令，如 python train.py；Ctrl+Enter 运行', value: cmd, onChange: (e) => setCmd(e.target.value), onKeyDown: onKey }),
          h('button', { className: 'dsh-ssh-btn', disabled: busy, onClick: run }, bg ? '启动后台' : '运行'),
        ),
        h('div', { className: 'row' },
          h('input', { className: 'grow', type: 'text', placeholder: '工作目录（默认项目目录）', value: cwd, onChange: (e) => setCwd(e.target.value) }),
          h('input', { type: 'number', style: { width: 90 }, placeholder: '超时ms', value: timeoutMs, onChange: (e) => setTimeoutMs(e.target.value) }),
          h('label', { style: { display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } },
            h('input', { type: 'checkbox', checked: bg, onChange: (e) => setBg(e.target.checked) }), '后台'),
        ),
        bg ? h('div', { className: 'row' },
          h('input', { className: 'grow', type: 'text', placeholder: '日志路径（默认 /tmp/dsh-bg-<随机>.log）', value: logPath, onChange: (e) => setLogPath(e.target.value) }),
        ) : null,
        h('div', { className: 'row' },
          h('button', { className: 'dsh-ssh-btn', onClick: clearOut }, '清空'),
          proc ? h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, '后台进程 PID=' + proc.pid) : null,
          proc ? h('button', { className: 'dsh-ssh-btn', onClick: checkProc }, '检查') : null,
          proc ? h('button', { className: 'dsh-ssh-btn', onClick: killProc }, '终止') : null,
          proc ? h('button', { className: 'dsh-ssh-btn', onClick: readLog }, '读日志') : null,
        ),
        h('div', { className: 'dsh-ssh-out' }, out.map((o, i) =>
          h('div', { key: i, className: o.kind === 'err' ? 'err' : o.kind === 'info' ? 'info' : undefined }, o.text)
        )),
      );
    }

    function SettingsPane(props) {
      const [host, setHost] = React.useState('');
      const [port, setPort] = React.useState('22');
      const [user, setUser] = React.useState('');
      const [auth, setAuth] = React.useState('key');
      const [keyPath, setKeyPath] = React.useState('');
      const [password, setPassword] = React.useState('');
      const [projectDir, setProjectDir] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [msg, setMsg] = React.useState(null);
      const [msgKind, setMsgKind] = React.useState('err');
      const conn = props.conn;
      React.useEffect(() => {
        if (conn) {
          setHost(conn.host || '');
          setPort(String(conn.port || 22));
          setUser(conn.user || '');
          setAuth(conn.auth || 'key');
          setKeyPath(conn.keyPath || '');
          setProjectDir(conn.projectDir || '');
        }
      }, [conn && conn.connected]);
      function connect() {
        setBusy(true); setMsg(null);
        rpc('connect', { host: host.trim(), port: Number(port) || 22, user: user.trim(), auth, keyPath: keyPath.trim(), password, projectDir: projectDir.trim() }).then((res) => {
          setBusy(false);
          if (res && res.ok) { setMsg('连接成功' + (res.whoami ? '，当前用户: ' + res.whoami : '')); setMsgKind('ok'); setPassword(''); props.onConnected(res); }
          else { setMsg((res && res.error) || '连接失败'); setMsgKind('err'); }
        }).catch((e) => { setBusy(false); setMsg(String((e && e.message) || e)); setMsgKind('err'); });
      }
      function disconnect() {
        setBusy(true);
        rpc('disconnect', {}).then(() => { setBusy(false); setMsg('已断开'); setMsgKind('ok'); props.onDisconnected(); }).catch((e) => { setBusy(false); setMsg(String((e && e.message) || e)); setMsgKind('err'); });
      }
      const field = (label, child) => h('div', { className: 'dsh-ssh-field' }, h('label', null, label), child);
      return h('div', { className: 'dsh-ssh-settings' },
        field('主机地址', h('input', { type: 'text', placeholder: '如 123.45.67.89', value: host, onChange: (e) => setHost(e.target.value) })),
        h('div', { style: { display: 'flex', gap: 6 } },
          h('div', { className: 'dsh-ssh-field', style: { flex: 1 } }, h('label', null, '端口'), h('input', { type: 'text', value: port, onChange: (e) => setPort(e.target.value) })),
          h('div', { className: 'dsh-ssh-field', style: { flex: 2 } }, h('label', null, '用户名'), h('input', { type: 'text', placeholder: '如 root', value: user, onChange: (e) => setUser(e.target.value) })),
        ),
        field('认证方式', h('select', { value: auth, onChange: (e) => setAuth(e.target.value) },
          h('option', { value: 'key' }, '密钥文件（推荐）'),
          h('option', { value: 'password' }, '密码'),
        )),
        auth === 'key' ? field('私钥路径（本机）', h('input', { type: 'text', placeholder: '如 C:\\Users\\you\\.ssh\\id_rsa', value: keyPath, onChange: (e) => setKeyPath(e.target.value) })) : null,
        auth === 'password' ? field('密码', h('input', { type: 'password', placeholder: '服务器登录密码', value: password, onChange: (e) => setPassword(e.target.value) })) : null,
        field('项目目录（服务器）', h('input', { type: 'text', placeholder: '如 /home/user/project 或 ~', value: projectDir, onChange: (e) => setProjectDir(e.target.value) })),
        h('div', { style: { display: 'flex', gap: 6 } },
          h('button', { className: 'dsh-ssh-btn', disabled: busy || (conn && conn.connected), onClick: connect }, '连接'),
          h('button', { className: 'dsh-ssh-btn', disabled: busy || !(conn && conn.connected), onClick: disconnect }, '断开'),
        ),
        msg ? h('div', { className: 'dsh-ssh-msg ' + msgKind }, msg) : null,
        h('div', { className: 'dsh-ssh-msg', style: { color: 'var(--dsw-alias-label-secondary)' } }, '提示：双击顶栏「代码模式」按钮可快速选择 VSCode SSH config 中的服务器连接；连接成功后右侧为文件+终端界面，左侧对话可直接让我操作服务器。'),
      );
    }

    // ---------- contenteditable editor selection helpers (single-layer) ----------
    function selOffsets(el) {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return null;
      const range = sel.getRangeAt(0);
      const pre = document.createRange();
      pre.selectNodeContents(el);
      pre.setEnd(range.startContainer, range.startOffset);
      const start = pre.toString().length;
      const end = start + range.toString().length;
      return { start, end };
    }
    function setSelOffsets(el, off) {
      if (!off) return;
      try {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let node;
        let cur = 0;
        let sn = null, so = 0, en = null, eo = 0;
        while ((node = walker.nextNode())) {
          const len = node.textContent.length;
          if (!sn && cur + len >= off.start) { sn = node; so = off.start - cur; }
          if (!en && cur + len >= off.end) { en = node; eo = off.end - cur; }
          if (sn && en) break;
          cur += len;
        }
        if (!sn) return;
        const range = document.createRange();
        range.setStart(sn, Math.max(0, Math.min(so, sn.textContent.length)));
        range.setEnd(en || sn, en ? Math.max(0, Math.min(eo, en.textContent.length)) : Math.max(0, Math.min(so, sn.textContent.length)));
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) {}
    }

    function fmtSize(n) {
      if (n >= 1048576) return (n / 1048576).toFixed(1) + 'M';
      if (n >= 1024) return Math.round(n / 1024) + 'K';
      return String(n);
    }

    function TreeItem(props) {
      const path = props.path;
      const name = props.name;
      const type = props.type;
      const depth = props.depth;
      const expanded = props.expanded;
      const sel = props.selected === path;
      const node = props.tree[path];
      const isDir = type === 'dir';
      const onClick = () => {
        props.setSelected(path);
        props.setSelectedType(type);
        if (isDir) {
          const next = !expanded;
          props.setExpanded(path, next);
          if (next && !node) props.loadDir(path);
        }
      };
      const onDoubleClick = () => {
        props.setSelected(path);
        props.setSelectedType(type);
        if (!isDir) props.openFile(path, name);
      };
      const onContextMenu = (e) => {
        e.preventDefault();
        e.stopPropagation();
        props.setSelected(path);
        props.setSelectedType(type);
        props.onMenu({ x: e.clientX, y: e.clientY, path, name, type });
      };
      const children = [];
      if (isDir && expanded) {
        if (node && node.loading) children.push(h('div', { key: 'l', className: 'dsh-ssh-tree-row', style: { paddingLeft: 8 + depth * 12 } }, '…加载中'));
        else if (node && node.error) children.push(h('div', { key: 'e', className: 'dsh-ssh-tree-row', style: { paddingLeft: 8 + depth * 12, color: 'var(--dsw-alias-state-error-primary)' } }, node.error));
        else if (node) {
          for (const e of node.entries) {
            const cp = path === '/' ? '/' + e.name : path + '/' + e.name;
            children.push(h(TreeItem, { key: cp, path: cp, name: e.name, type: e.type, size: e.size, depth: depth + 1, expanded: !!props.expandedMap[cp], tree: props.tree, selected: props.selected, setSelected: props.setSelected, setSelectedType: props.setSelectedType, setExpanded: props.setExpanded, loadDir: props.loadDir, openFile: props.openFile, onMenu: props.onMenu, expandedMap: props.expandedMap }));
          }
        }
      }
      return h('div', null,
        h('div', { className: 'dsh-ssh-tree-row' + (sel ? ' sel' : ''), style: { paddingLeft: 4 + depth * 12 }, onClick, onDoubleClick, onContextMenu, title: path },
          h('span', { className: 'dsh-ssh-arrow' }, isDir ? (expanded ? '▾' : '▸') : ''),
          isDir ? IconFolder(expanded) : (type === 'link' ? IconLink() : IconFile()),
          h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, name),
          !isDir && props.size ? h('span', { style: { fontSize: 10, color: 'var(--dsw-alias-label-secondary)', flex: 'none', marginLeft: 4 } }, fmtSize(props.size)) : null,
        ),
        children.length ? h('div', { className: 'dsh-ssh-tree-children' }, children) : null,
      );
    }

    function FilesPane(props) {
      const [newKind, setNewKind] = React.useState(null);
      const [newName, setNewName] = React.useState('');
      const [newDir, setNewDir] = React.useState(null);
      const [confirmDel, setConfirmDel] = React.useState(null);
      const [menu, setMenu] = React.useState(null);
      const [rename, setRename] = React.useState(null);
      const [renameName, setRenameName] = React.useState('');
      const [cursor, setCursor] = React.useState({ line: 1, col: 1 });
      const root = props.root;
      const baseDir = newDir || root;
      React.useEffect(() => {
        if (!menu) return;
        const close = () => setMenu(null);
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
      }, [menu]);
      function parentDir(p) {
        const i = String(p).lastIndexOf('/');
        return i <= 0 ? '/' : String(p).slice(0, i);
      }
      function doNew() {
        const n = newName.trim();
        if (!n) return;
        const p = baseDir === '/' ? '/' + n : baseDir + '/' + n;
        const done = (res) => {
          setNewKind(null); setNewName(''); setNewDir(null);
          if ((res && res.ok) || (newKind === 'file' && res && res.ok !== false)) {
            props.refresh();
            if (newKind === 'file') props.openFile(p, n);
          } else props.notice((res && res.error) || '操作失败');
        };
        if (newKind === 'dir') rpc('mkdir', { path: p }).then(done).catch((e) => props.notice(String((e && e.message) || e)));
        else rpc('write-file', { path: p, content: '' }).then(done).catch((e) => props.notice(String((e && e.message) || e)));
      }
      function doRename() {
        const nn = renameName.trim();
        if (!rename || !nn) { setRename(null); return; }
        rpc('rename', { path: rename.path, newName: nn }).then((res) => {
          setRename(null);
          if (res && res.ok) { props.closeTab(rename.path); props.refresh(); } else props.notice((res && res.error) || '重命名失败');
        }).catch((e) => { setRename(null); props.notice(String((e && e.message) || e)); });
      }
      function menuNew(kind) {
        if (!menu) return;
        const target = menu.type === 'dir' ? menu.path : parentDir(menu.path);
        setNewKind(kind);
        setNewName('');
        setNewDir(target);
        setMenu(null);
      }
      function menuRename() {
        if (!menu) return;
        setRename({ path: menu.path });
        setRenameName(menu.name);
        setMenu(null);
      }
      function menuDelete() {
        if (!menu) return;
        const p = menu.path;
        const isDir = menu.type === 'dir';
        setMenu(null);
        if (!window.confirm('确定删除 ' + menu.name + '？' + (isDir ? '（目录将递归删除）' : ''))) return;
        rpc('delete', { path: p, recursive: isDir }).then((res) => {
          if (res && res.ok) { props.closeTab(p); props.refresh(); } else props.notice((res && res.error) || '删除失败');
        }).catch((e) => props.notice(String((e && e.message) || e)));
      }
      function doDelete() {
        const p = props.selected;
        if (!p) return;
        if (confirmDel !== p) { setConfirmDel(p); return; }
        const isDir = !!(props.tree[p] && props.tree[p].entries) || props.selectedType === 'dir';
        rpc('delete', { path: p, recursive: isDir }).then((res) => {
          setConfirmDel(null);
          if (res && res.ok) { props.closeTab(p); props.refresh(); } else props.notice((res && res.error) || '删除失败');
        }).catch((e) => props.notice(String((e && e.message) || e)));
      }
      const activeTab = props.tabs.find((t) => t.path === props.active);
      const lineRef = React.useRef(null);
      const wrapRef = React.useRef(null);
      const editRef = React.useRef(null);
      function syncScroll(e) {
        const t = e.target;
        if (lineRef.current) lineRef.current.scrollTop = t.scrollTop;
      }
      function syncCursor() {
        const el = editRef.current;
        if (!el || !activeTab) return;
        const off = selOffsets(el);
        const pos = off ? off.start : 0;
        const text = activeTab.content;
        let line = 1;
        let lastNL = -1;
        for (let i = 0; i < pos; i++) {
          if (text[i] === '\n') { line++; lastNL = i; }
        }
        setCursor({ line, col: pos - lastNL });
      }
      function onLineClick(e) {
        const el = editRef.current;
        if (!el || !activeTab) return;
        const lineHeight = 20;
        const line = Math.floor((e.nativeEvent.offsetY - 8) / lineHeight);
        const text = activeTab.content;
        const lines = text.split('\n');
        if (line < 0 || line >= lines.length) return;
        let start = 0;
        for (let i = 0; i < line; i++) start += lines[i].length + 1;
        const end = start + lines[line].length;
        el.focus();
        setSelOffsets(el, { start, end });
        syncCursor();
      }
      function onEditKey(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          document.execCommand('insertText', false, '\n');
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          document.execCommand('insertText', false, '    ');
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); props.saveFile(activeTab.path); }
      }
      function onEditInput(e) {
        const el = e.currentTarget;
        const off = selOffsets(el);
        const text = el.textContent || '';
        props.setContent(activeTab.path, text);
        requestAnimationFrame(() => { try { setSelOffsets(el, off); } catch (err) {} });
      }
      function onEditPaste(e) {
        e.preventDefault();
        let text = '';
        if (e.clipboardData) text = e.clipboardData.getData('text/plain');
        document.execCommand('insertText', false, text);
      }
      let editor = h('div', { className: 'dsh-ssh-empty' }, '在左侧选择文件查看/编辑');
      if (activeTab) {
        if (activeTab.loading) {
          editor = h('div', { className: 'dsh-ssh-empty' }, '加载中…');
        } else if (activeTab.error) {
          editor = h('div', { className: 'dsh-ssh-empty dsh-ssh-msg err' }, activeTab.error);
        } else {
          const lang = langOf(activeTab.name);
          const lines = activeTab.content.split('\n').length;
          const hlHtml = highlight(activeTab.content, lang);
          const nums = lines <= 20000 ? Array.from({ length: lines }, (_, i) => i + 1).join('\n') : '';
          editor = h('div', { className: 'dsh-ssh-editor' },
            h('div', { className: 'dsh-ssh-editor-tabs' }, props.tabs.map((t) =>
              h('div', { key: t.path, className: 'dsh-ssh-editor-tab' + (t.path === props.active ? ' on' : ''), onClick: () => props.setActive(t.path), onAuxClick: (e) => { if (e.button === 1) { e.preventDefault(); props.closeTab(t.path); } }, title: '单击切换，中键关闭' },
                t.dirty ? h('span', { className: 'dsh-ssh-dirty' }) : null,
                h('span', null, t.name),
                h('span', { className: 'x', onClick: (e) => { e.stopPropagation(); props.closeTab(t.path); } }, '✕'),
              )
            )),
            h('div', { className: 'dsh-ssh-edit' },
              h('pre', { className: 'dsh-ssh-linenums', ref: lineRef, onClick: onLineClick, title: '点击选中整行' }, nums),
              h('div', { className: 'dsh-ssh-codewrap', ref: wrapRef, onScroll: syncScroll },
                h('div', {
                  key: activeTab.path,
                  className: 'dsh-ssh-codehl',
                  ref: editRef,
                  contentEditable: true,
                  suppressContentEditableWarning: true,
                  spellCheck: false,
                  autoCapitalize: 'off',
                  autoCorrect: 'off',
                  dangerouslySetInnerHTML: { __html: hlHtml },
                  onInput: onEditInput,
                  onKeyDown: onEditKey,
                  onPaste: onEditPaste,
                  onSelect: syncCursor,
                  onClick: syncCursor,
                  onKeyUp: syncCursor,
                }),
              ),
            ),
            h('div', { className: 'dsh-ssh-editor-bar' },
              h('span', { className: 'sp', style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, activeTab.name + (activeTab.truncated ? '（过大，仅显示前 1MB）' : '') + (activeTab.binary ? '（二进制）' : '')),
              h('span', null, lang),
              h('span', null, lines + ' 行'),
              h('span', null, '行 ' + cursor.line + '，列 ' + cursor.col),
              h('span', null, props.saving === activeTab.path ? '保存中…' : (activeTab.dirty ? '● 未保存' : '已保存')),
              activeTab.saveError ? h('span', null, activeTab.saveError) : null,
              h('button', { className: 'dsh-ssh-btn', style: { color: '#ffffff' }, disabled: !activeTab.dirty || props.saving === activeTab.path, onClick: () => props.saveFile(activeTab.path) }, '保存'),
            ),
          );
        }
      }
      return h('div', { className: 'dsh-ssh-files' },
        h('div', { className: 'dsh-ssh-tree' },
          h('div', { className: 'dsh-ssh-toolbar' },
            h('span', { style: { fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 110 } }, props.root || ''),
            h('span', { className: 'sp' }),
            h('button', { className: 'dsh-ssh-btn', title: '刷新', onClick: props.refresh }, '⟳'),
          ),
          h('div', { className: 'dsh-ssh-toolbar' },
            h('button', { className: 'dsh-ssh-btn', onClick: () => { setNewKind('file'); setNewName(''); setNewDir(null); } }, '新建文件'),
            h('button', { className: 'dsh-ssh-btn', onClick: () => { setNewKind('dir'); setNewName(''); setNewDir(null); } }, '新建文件夹'),
            h('button', { className: 'dsh-ssh-btn', style: confirmDel && confirmDel === props.selected ? { color: 'var(--dsw-alias-state-error-primary)' } : undefined, onClick: doDelete, disabled: !props.selected }, confirmDel && confirmDel === props.selected ? '确认删除?' : '删除'),
          ),
          newKind ? h('div', { className: 'dsh-ssh-newrow' },
            h('input', { type: 'text', placeholder: (newKind === 'dir' ? '文件夹名称' : '文件名') + '（于 ' + (baseDir || '~') + '）', value: newName, autoFocus: true, onChange: (e) => setNewName(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') doNew(); } }),
            h('button', { className: 'dsh-ssh-btn', onClick: doNew }, '确定'),
            h('button', { className: 'dsh-ssh-btn', onClick: () => { setNewKind(null); setNewDir(null); } }, '取消'),
          ) : null,
          rename ? h('div', { className: 'dsh-ssh-newrow' },
            h('input', { type: 'text', placeholder: '重命名为', value: renameName, autoFocus: true, onChange: (e) => setRenameName(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') doRename(); if (e.key === 'Escape') setRename(null); } }),
            h('button', { className: 'dsh-ssh-btn', onClick: doRename }, '确定'),
            h('button', { className: 'dsh-ssh-btn', onClick: () => setRename(null) }, '取消'),
          ) : null,
          root ? h(TreeItem, { path: root, name: root, type: 'dir', depth: 0, expanded: !!props.expandedMap[root], tree: props.tree, selected: props.selected, setSelected: props.setSelected, setSelectedType: props.setSelectedType, setExpanded: props.setExpanded, loadDir: props.loadDir, openFile: props.openFile, onMenu: setMenu, expandedMap: props.expandedMap }) : h('div', { className: 'dsh-ssh-empty' }, '未连接'),
        ),
        editor,
        menu ? h('div', { className: 'dsh-ssh-menu', style: { left: Math.min(menu.x, window.innerWidth - 170), top: Math.min(menu.y, window.innerHeight - 180) }, onMouseDown: (e) => e.stopPropagation() },
          h('div', { className: 'dsh-ssh-menu-item', onClick: () => menuNew('file') }, '新建文件'),
          h('div', { className: 'dsh-ssh-menu-item', onClick: () => menuNew('dir') }, '新建文件夹'),
          h('div', { className: 'dsh-ssh-menu-sep' }),
          h('div', { className: 'dsh-ssh-menu-item', onClick: menuRename }, '重命名'),
          h('div', { className: 'dsh-ssh-menu-item danger', onClick: menuDelete }, '删除'),
          h('div', { className: 'dsh-ssh-menu-sep' }),
          h('div', { className: 'dsh-ssh-menu-item', onClick: () => { setMenu(null); props.refresh(); } }, '刷新'),
        ) : null,
      );
    }

    function SshPanel() {
      const [tab, setTab] = React.useState('files');
      const [conn, setConn] = React.useState(null);
      const [root, setRoot] = React.useState(null);
      const [tree, setTree] = React.useState({});
      const [expandedMap, setExpandedMap] = React.useState({});
      const [tabs, setTabs] = React.useState([]);
      const [active, setActive] = React.useState(null);
      const [saving, setSaving] = React.useState(null);
      const [wide, setWide] = React.useState(true);
      const [panelW, setPanelW] = React.useState(null);
      const [notice, setNotice] = React.useState(null);
      const [selected, setSelected] = React.useState(null);
      const [selectedType, setSelectedType] = React.useState(null);
      const effW = panelW ? (panelW + 'px') : (wide ? 'min(48vw,860px)' : '380px');
      React.useEffect(() => {
        const d = injectStyle(FRAME_PAD_CSS + effW + '!important}');
        return d;
      }, [effW]);
      function startResize(e) {
        e.preventDefault();
        const startX = e.clientX;
        const startW = panelW || Math.min(window.innerWidth * 0.48, 860);
        const onMove = (ev) => {
          const w = Math.max(320, Math.min(startW + (startX - ev.clientX), window.innerWidth - 220));
          setPanelW(Math.round(w));
        };
        const onUp = () => {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          document.body.style.cursor = '';
        };
        document.body.style.cursor = 'col-resize';
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      }
      React.useEffect(() => {
        rpc('get-state', {}).then((res) => {
          setConn(res);
          if (res && res.connected && res.projectDir) {
            setRoot(res.projectDir);
            loadDir(res.projectDir);
            setExpandedMap((m) => Object.assign({}, m, { [res.projectDir]: true }));
          }
        }).catch((e) => setNotice(String((e && e.message) || e)));
      }, []);
      function loadDir(path) {
        setTree((t) => Object.assign({}, t, { [path]: Object.assign({}, t[path] || {}, { loading: true, error: null }) }));
        rpc('list-dir', { path }).then((res) => {
          setTree((t) => Object.assign({}, t, { [path]: { entries: (res && res.entries) || [], error: (res && res.error) || null, loading: false } }));
        }).catch((e) => setTree((t) => Object.assign({}, t, { [path]: { entries: [], error: String((e && e.message) || e), loading: false } })));
      }
      function setExpanded(path, next) {
        setExpandedMap((m) => Object.assign({}, m, { [path]: next }));
        if (next && !tree[path]) loadDir(path);
      }
      function refresh() {
        setTree({});
        if (root) loadDir(root);
      }
      function openFile(path, name) {
        if (tabs.some((t) => t.path === path)) { setActive(path); return; }
        setTabs((ts) => ts.concat([{ path, name, content: '', saved: '', dirty: false, loading: true, error: null, truncated: false, binary: false, saveError: null }]));
        setActive(path);
        rpc('read-file', { path }).then((res) => {
          setTabs((ts) => ts.map((t) => t.path === path ? Object.assign({}, t, { content: (res && res.content) || '', saved: (res && res.content) || '', loading: false, error: (res && res.error) || null, truncated: !!(res && res.truncated), binary: !!(res && res.binary) }) : t));
        }).catch((e) => setTabs((ts) => ts.map((t) => t.path === path ? Object.assign({}, t, { loading: false, error: String((e && e.message) || e) }) : t)));
      }
      function closeTab(path) {
        const t = tabs.find((x) => x.path === path);
        if (t && t.dirty && !window.confirm('文件「' + t.name + '」未保存，确定关闭？')) return;
        const rest = tabs.filter((x) => x.path !== path);
        setTabs(rest);
        if (active === path) setActive(rest.length ? rest[rest.length - 1].path : null);
      }
      function setContent(path, value) {
        setTabs((ts) => ts.map((t) => t.path === path ? Object.assign({}, t, { content: value, dirty: value !== t.saved, saveError: null }) : t));
      }
      function saveFile(path) {
        const t = tabs.find((x) => x.path === path);
        if (!t || !t.dirty || saving) return;
        setSaving(path);
        rpc('write-file', { path, content: t.content }).then((res) => {
          setSaving(null);
          if (res && res.ok) setTabs((ts) => ts.map((x) => x.path === path ? Object.assign({}, x, { saved: x.content, dirty: false, saveError: null }) : x));
          else setTabs((ts) => ts.map((x) => x.path === path ? Object.assign({}, x, { saveError: (res && res.error) || '保存失败' }) : x));
        }).catch((e) => { setSaving(null); setTabs((ts) => ts.map((x) => x.path === path ? Object.assign({}, x, { saveError: String((e && e.message) || e) }) : x)); });
      }
      function onConnected() {
        rpc('get-state', {}).then((res) => {
          setConn(res);
          setTree({});
          if (res && res.projectDir) {
            setRoot(res.projectDir);
            setTab('files');
            loadDir(res.projectDir);
            setExpandedMap((m) => Object.assign({}, m, { [res.projectDir]: true }));
          }
        }).catch((e) => setNotice(String((e && e.message) || e)));
      }
      function onDisconnected() { setConn({ connected: false }); setRoot(null); setTree({}); setTabs([]); setActive(null); }
      const dotCls = conn && conn.connected ? 'ok' : conn && conn.connecting ? 'busy' : 'off';
      const title = conn && conn.connected ? (conn.user + '@' + conn.host) : 'SSH 云端开发';
      return h('div', { 'data-dsh-ssh-panel': '', className: 'dsh-ssh-panel' + (wide && !panelW ? '' : ' dsh-ssh-panel-narrow'), style: panelW ? { width: panelW + 'px' } : undefined },
        h('div', { className: 'dsh-ssh-resizer', title: '拖动调整面板宽度', onMouseDown: startResize }),
        h('div', { className: 'dsh-ssh-head' },
          h('span', { className: 'dsh-ssh-dot ' + dotCls }),
          h('span', { className: 'dsh-ssh-title', title }, title),
          h('span', { style: { fontSize: 10, color: '#969696', flex: 'none' } }, PLUGIN_VERSION),
          h('button', { className: 'dsh-ssh-btn', onClick: () => setTab('settings') }, '设置'),
          h('button', { className: 'dsh-ssh-btn', title: '切换面板宽度（半屏/常规）', onClick: () => { setPanelW(null); setWide(!wide); } }, wide ? '半屏' : '窄屏'),
          h('button', { className: 'dsh-ssh-btn', title: '关闭面板', onClick: () => { store.open = false; bump(); } }, '✕'),
        ),
        h('div', { className: 'dsh-ssh-tabs' },
          h('div', { className: 'dsh-ssh-tab' + (tab === 'files' ? ' dsh-ssh-tab-on' : ''), onClick: () => setTab('files') }, '文件'),
          h('div', { className: 'dsh-ssh-tab' + (tab === 'cmd' ? ' dsh-ssh-tab-on' : ''), onClick: () => setTab('cmd') }, '命令'),
          h('div', { className: 'dsh-ssh-tab' + (tab === 'term' ? ' dsh-ssh-tab-on' : ''), onClick: () => setTab('term') }, '终端'),
          h('div', { className: 'dsh-ssh-tab' + (tab === 'settings' ? ' dsh-ssh-tab-on' : ''), onClick: () => setTab('settings') }, '设置'),
        ),
        h('div', { className: 'dsh-ssh-body' },
          tab === 'files' ? h(FilesPane, { root, tree, expandedMap, tabs, active, selected, selectedType, notice: setNotice, loadDir, setExpanded, refresh, openFile, closeTab, setActive, setContent, saveFile, saving, setSelected, setSelectedType }) : null,
          tab === 'cmd' ? h(CmdPane, null) : null,
          tab === 'term' ? h(TermPane, { conn }) : null,
          tab === 'settings' ? h(SettingsPane, { conn, onConnected, onDisconnected }) : null,
        ),
        h('div', { className: 'dsh-ssh-status' },
          h('span', null, conn && conn.connected ? '已连接' : conn && conn.connecting ? '连接中…' : '未连接'),
          notice ? h('span', { style: { color: 'var(--dsw-alias-state-error-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: notice }, notice) : null,
        ),
      );
    }

    function OverlayPanel() {
      useStore();
      if (!store.open) return null;
      return h(SshPanel, null);
    }

    // ---------- plugin body ----------
    const inject = [];

    function apply(ctx) {
      const baseDispose = injectStyle(BASE_CSS + VSC_CSS);
      const slots = ctx.get('slots');
      let disposeSlots = [];
      if (slots && typeof slots.inject === 'function') {
        try {
          disposeSlots.push(slots.inject('conversation.session.header.actions', () => slots.register({ name: 'conversation.session.header.actions', id: 'ssh-panel-toggle', order: -5 }, () => h(ToggleButton, null))));
          disposeSlots.push(slots.inject('sidebar.footer.action', () => slots.register({ name: 'sidebar.footer.action', id: 'ssh-code-mode', order: 10 }, () => h(SidebarToggle, null))));
          disposeSlots.push(slots.inject('shell.overlay', () => slots.register({ name: 'shell.overlay', id: 'ssh-code-panel', order: 40 }, () => h(OverlayPanel, null))));
          disposeSlots.push(slots.inject('shell.overlay', () => slots.register({ name: 'shell.overlay', id: 'ssh-picker', order: 50 }, () => h(SshPicker, null))));
        } catch (error) {
          console.error('[ssh-cloud-dev] slot registration failed:', error);
        }
      } else {
        console.error('[ssh-cloud-dev] slots service unavailable');
      }
      ctx.effect(() => () => {
        try { baseDispose(); } catch (e) {}
        for (const d of disposeSlots) { try { d(); } catch (e) {} }
      }, 'ssh-cloud-dev: client cleanup');
    }

    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  }
});
