#!/usr/bin/env node
/**
 * knowledge-map 构建脚本
 *
 * 用法：
 *   node build.mjs <topic>/<topic>.data.mjs [--out <file.html>] [--strict]
 *
 * - 读取数据文件（ES Module，`export default { meta, groups, nodes, ... }`）
 * - 自动去除多行字符串的公共缩进（方便在模板字符串里写 Markdown / 代码）
 * - 校验结构与引用，打印错误（会中断构建）和建议（不中断，--strict 时也中断）
 * - 将数据内联进 resources/template.html，输出单文件 HTML（默认与数据文件同目录、同名 .html）
 */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.resolve(here, '../resources/template.html');

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const outIdx = args.indexOf('--out');
const outArg = outIdx >= 0 ? args[outIdx + 1] : null;
const input = args.find((a, i) => !a.startsWith('--') && (outIdx < 0 || i !== outIdx + 1));
if (!input) {
  console.error('用法: node build.mjs <topic>/<topic>.data.mjs [--out file.html] [--strict]');
  process.exit(2);
}
const inPath = path.resolve(input);
const outPath = path.resolve(
  outArg || inPath.replace(/\.data\.(m?js|json)$/i, '.html').replace(/\.(m?js|json)$/i, '.html')
);
if (outPath === inPath) { console.error('输出路径与输入相同，请用 --out 指定'); process.exit(2); }

/* ---------------- 加载 ---------------- */
let data;
try {
  if (/\.json$/i.test(inPath)) data = JSON.parse(await readFile(inPath, 'utf8'));
  else data = (await import(pathToFileURL(inPath).href + '?t=' + Date.now())).default;
} catch (e) {
  console.error('❌ 无法加载数据文件：', e.message);
  process.exit(1);
}
if (!data || typeof data !== 'object') { console.error('❌ 数据文件必须 export default 一个对象'); process.exit(1); }

/* ---------------- 多行字符串去缩进 ---------------- */
function dedent(s) {
  if (!s.includes('\n')) return s;
  let lines = s.replace(/\r\n/g, '\n').split('\n');
  while (lines.length && lines[0].trim() === '') lines.shift();
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  const ind = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^[ \t]*/)[0].length));
  return lines.map(l => l.slice(Math.min(ind, l.match(/^[ \t]*/)[0].length))).join('\n');
}
function walk(v) {
  if (typeof v === 'string') return dedent(v);
  if (Array.isArray(v)) return v.map(walk);
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = walk(v[k]); return o; }
  return v;
}
data = walk(data);

/* ---------------- 校验 ---------------- */
const errors = [], warns = [];
const E = (w, m) => errors.push(`${w}: ${m}`);
const W = (w, m) => warns.push(`${w}: ${m}`);
const isStr = v => typeof v === 'string' && v.trim() !== '';
const ID_RE = /^[A-Za-z0-9_-]+$/;

const meta = data.meta || {};
if (!isStr(meta.id)) E('meta', '缺少 meta.id（用作本地进度存储键，请用稳定的英文 id）');
else if (!ID_RE.test(meta.id)) E('meta', `meta.id "${meta.id}" 只能包含字母、数字、-、_`);
if (!isStr(meta.title)) E('meta', '缺少 meta.title');
if (!isStr(meta.intro)) W('meta', '建议填写 meta.intro（欢迎页与架构总览的导读）');

const groups = data.groups || [];
const nodes = data.nodes || [];
if (!groups.length) E('groups', '至少需要一个分组');
if (!nodes.length) E('nodes', '至少需要一个知识点');
const G = new Map();
groups.forEach((g, i) => {
  const w = `groups[${i}]`;
  if (!isStr(g.id)) E(w, '缺少 id');
  else if (G.has(g.id)) E(w, `分组 id 重复: ${g.id}`);
  else G.set(g.id, g);
  if (!isStr(g.name)) E(w, '缺少 name');
});
const N = new Map();
nodes.forEach((n, i) => {
  const w = `nodes[${i}]`;
  if (!isStr(n.id)) return E(w, '缺少 id');
  if (!ID_RE.test(n.id)) E(w, `id "${n.id}" 只能包含字母、数字、-、_（用于 URL 与图谱）`);
  if (N.has(n.id)) E(w, `知识点 id 重复: ${n.id}`);
  N.set(n.id, n);
});

const KNOWN = new Set(['md', 'section', 'callout', 'mermaid', 'table', 'code', 'steps', 'cards', 'compare', 'flip', 'timeline', 'tabs', 'details', 'layers', 'chart', 'html', 'image']);
const VISUAL = new Set(['mermaid', 'table', 'steps', 'cards', 'compare', 'flip', 'timeline', 'layers', 'chart', 'html', 'image', 'code']);
const MERMAID_HEAD = /^(%%.*\n\s*)*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram(-v2)?|erDiagram|gantt|pie|journey|gitGraph|mindmap|timeline|quadrantChart|xychart-beta|block-beta|sankey-beta|packet-beta|architecture-beta|requirementDiagram|C4Context|kanban)\b/;
const SEQ_RESERVED = new Set(['opt', 'alt', 'else', 'loop', 'par', 'and', 'end', 'rect', 'box', 'note', 'critical', 'option', 'break', 'activate', 'deactivate', 'autonumber', 'title']);
function checkMermaidCode(w, code) {
  if (!isStr(code)) return;
  const trimmed = code.trim();
  if (!MERMAID_HEAD.test(trimmed)) E(w, 'mermaid code 首行必须是图类型声明（如 flowchart LR / sequenceDiagram）');
  if (/^(%%.*\n\s*)*sequenceDiagram\b/.test(trimmed)) {
    for (const m of trimmed.matchAll(/^\s*(?:participant|actor)\s+([A-Za-z0-9_-]+)/gm)) {
      if (SEQ_RESERVED.has(m[1].toLowerCase())) {
        E(w, `sequenceDiagram 参与者 ID "${m[1]}" 与 Mermaid 关键字冲突，请换一个名字`);
      }
    }
  }
}
const CALLOUTS = new Set(['tip', 'warn', 'danger', 'key', 'analogy', 'info', 'question']);
const refNode = (w, id, what = '引用') => { if (!N.has(id)) E(w, `${what}了不存在的知识点 "${id}"`); };
const wikiRefs = (w, s) => {
  if (typeof s !== 'string') return;
  for (const m of s.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)) refNode(w, m[1].trim(), '[[链接]]');
};
const stats = { blocks: {}, quiz: 0 };

function checkBlocks(w, blocks) {
  if (blocks == null) return;
  if (!Array.isArray(blocks)) return E(w, 'blocks 必须是数组');
  blocks.forEach((b, i) => checkBlock(`${w}.blocks[${i}]`, b));
}
function checkBlock(w, b) {
  if (!b || typeof b !== 'object') return E(w, 'block 必须是对象');
  if (!KNOWN.has(b.type)) return E(w, `未知 block 类型 "${b.type}"，可用：${[...KNOWN].join(', ')}`);
  w = `${w}<${b.type}>`;
  stats.blocks[b.type] = (stats.blocks[b.type] || 0) + 1;
  const need = (k, test = isStr) => { if (!test(b[k])) E(w, `缺少或无效的字段 ${k}`); };
  const arr = v => Array.isArray(v) && v.length > 0;
  wikiRefs(w, b.md); wikiRefs(w, b.caption);
  switch (b.type) {
    case 'md': need('md'); break;
    case 'section': need('title'); break;
    case 'callout': need('md'); if (b.style && !CALLOUTS.has(b.style)) E(w, `style 只能是 ${[...CALLOUTS].join('/')}`); break;
    case 'mermaid':
      need('code');
      checkMermaidCode(w, b.code);
      if (isStr(b.code) && /\bclick\b/.test(b.code)) {
        for (const m of b.code.matchAll(/#\/node\/([A-Za-z0-9_-]+)/g)) refNode(w, m[1]);
      }
      break;
    case 'table':
      need('headers', arr); need('rows', arr);
      if (arr(b.headers) && arr(b.rows)) b.rows.forEach((r, j) => {
        if (!Array.isArray(r)) E(w, `rows[${j}] 必须是数组`);
        else { if (r.length !== b.headers.length) W(w, `rows[${j}] 有 ${r.length} 列，表头 ${b.headers.length} 列`); r.forEach(c => wikiRefs(w, c)); }
      });
      break;
    case 'code': {
      need('code');
      const n = isStr(b.code) ? b.code.split('\n').length : 0;
      (b.highlight || []).forEach(l => { if (l < 1 || l > n) W(w, `highlight 行号 ${l} 超出范围 1-${n}`); });
      (b.notes || []).forEach((x, j) => { if (!(x.line >= 1 && x.line <= n)) W(w, `notes[${j}].line 超出范围`); if (!isStr(x.text)) E(w, `notes[${j}] 缺少 text`); });
      break;
    }
    case 'steps': {
      need('steps', arr);
      const n = b.code && isStr(b.code.code) ? b.code.code.split('\n').length : 0;
      (b.steps || []).forEach((s, j) => {
        const sw = `${w}.steps[${j}]`;
        if (!isStr(s.title)) E(sw, '缺少 title');
        if (!isStr(s.md) && !arr(s.blocks)) W(sw, '步骤没有内容（md 或 blocks）');
        wikiRefs(sw, s.md);
        if (s.node) refNode(sw, s.node);
        if (s.lines && !b.code) W(sw, '设置了 lines 但 steps 块没有 code');
        (s.lines || []).forEach(l => { if (n && (l < 1 || l > n)) W(sw, `lines 行号 ${l} 超出范围 1-${n}`); });
        checkBlocks(sw, s.blocks);
      });
      break;
    }
    case 'cards':
      need('items', arr);
      (b.items || []).forEach((x, j) => { if (!isStr(x.title)) E(`${w}.items[${j}]`, '缺少 title'); if (x.node) refNode(`${w}.items[${j}]`, x.node); wikiRefs(w, x.md); });
      break;
    case 'compare':
      need('items', arr);
      (b.items || []).forEach((x, j) => { if (!isStr(x.title)) E(`${w}.items[${j}]`, '缺少 title'); });
      if ((b.items || []).length > 4) W(w, 'compare 超过 4 列会很挤，考虑改用 table');
      break;
    case 'flip':
      need('items', arr);
      (b.items || []).forEach((x, j) => { if (!isStr(x.front) || !isStr(x.back)) E(`${w}.items[${j}]`, '需要 front 和 back'); });
      break;
    case 'timeline':
      need('items', arr);
      (b.items || []).forEach((x, j) => { if (!isStr(x.title)) E(`${w}.items[${j}]`, '缺少 title'); });
      break;
    case 'tabs':
      need('tabs', arr);
      (b.tabs || []).forEach((t, j) => { if (!isStr(t.label)) E(`${w}.tabs[${j}]`, '缺少 label'); wikiRefs(w, t.md); checkBlocks(`${w}.tabs[${j}]`, t.blocks); });
      break;
    case 'details':
      if (!isStr(b.summary) && !isStr(b.title)) W(w, '建议提供 summary（折叠标题）');
      checkBlocks(w, b.blocks);
      break;
    case 'layers':
      need('layers', arr);
      (b.layers || []).forEach((L, j) => {
        if (!isStr(L.name)) E(`${w}.layers[${j}]`, '缺少 name');
        (L.items || []).forEach((it, k) => { if (typeof it === 'object' && it.node) refNode(`${w}.layers[${j}].items[${k}]`, it.node); });
      });
      break;
    case 'chart': need('config', v => v && typeof v === 'object' && v.type && v.data); break;
    case 'html': need('html'); break;
    case 'image': need('src'); break;
  }
}

function checkQuiz(w, quiz) {
  if (quiz == null) return;
  if (!Array.isArray(quiz)) return E(w, 'quiz 必须是数组');
  quiz.forEach((q, i) => {
    const qw = `${w}.quiz[${i}]`; stats.quiz++;
    if (!isStr(q.q)) E(qw, '缺少题干 q');
    const t = q.type || (Array.isArray(q.answer) ? 'multi' : typeof q.answer === 'boolean' ? 'judge' : 'single');
    if (t === 'judge') { if (typeof q.answer !== 'boolean') E(qw, '判断题 answer 必须是 true/false'); }
    else {
      if (!Array.isArray(q.options) || q.options.length < 2) E(qw, '选择题至少需要 2 个 options');
      const ans = t === 'multi' ? q.answer : [q.answer];
      if (!Array.isArray(ans) || !ans.length) E(qw, 'answer 无效（单选为下标数字，多选为下标数组，判断为布尔）');
      else ans.forEach(a => { if (!Number.isInteger(a) || a < 0 || a >= (q.options || []).length) E(qw, `answer 下标 ${a} 超出 options 范围`); });
    }
    if (!isStr(q.explain)) W(qw, '建议写 explain：讲清为什么对/为什么错，这是自测最有价值的部分');
  });
}

nodes.forEach((n, i) => {
  if (!isStr(n.id)) return;
  const w = `node "${n.id}"`;
  if (!isStr(n.title)) E(w, '缺少 title');
  if (!G.has(n.group)) E(w, `group "${n.group}" 不存在`);
  if (!isStr(n.summary)) W(w, '缺少 summary（一句话说清它是什么）');
  if (!isStr(n.hook)) W(w, '缺少 hook（引发好奇的问题/场景）');
  if (n.difficulty != null && ![1, 2, 3].includes(n.difficulty)) E(w, 'difficulty 只能是 1/2/3');
  (n.prereq || []).forEach(p => { refNode(w, p, 'prereq '); if (p === n.id) E(w, '不能把自己设为前置'); });
  (n.related || []).forEach(p => refNode(w, p, 'related '));
  wikiRefs(w, n.hook); wikiRefs(w, n.summary); (n.takeaways || []).forEach(t => wikiRefs(w, t));
  checkBlocks(w, n.blocks);
  checkQuiz(w, n.quiz);
  const blocks = JSON.stringify(n.blocks || []);
  if (!(n.blocks || []).length) W(w, '没有任何 blocks 内容');
  else if (![...VISUAL].some(t => blocks.includes(`"type":"${t}"`))) W(w, '全是文字，建议至少加一个图/表/步骤/卡片等可视化块');
  if (!(n.quiz || []).length) W(w, '没有自测题');
  if (!(n.takeaways || []).length) W(w, '缺少 takeaways（要点回顾）');
});

// 前置依赖环检测
{
  const color = {}; const stack = [];
  const dfs = id => {
    color[id] = 1; stack.push(id);
    for (const p of (N.get(id).prereq || [])) {
      if (!N.has(p)) continue;
      if (color[p] === 1) { E('prereq', `存在循环依赖：${[...stack.slice(stack.indexOf(p)), p].join(' → ')}`); continue; }
      if (!color[p]) dfs(p);
    }
    stack.pop(); color[id] = 2;
  };
  for (const id of N.keys()) if (!color[id]) dfs(id);
}
// 孤立节点
{
  const linked = new Set();
  nodes.forEach(n => { (n.prereq || []).concat(n.related || []).forEach(p => { linked.add(p); linked.add(n.id); }); });
  (data.links || []).forEach(l => { linked.add(l.from); linked.add(l.to); });
  if (nodes.length > 1) nodes.forEach(n => { if (n.id && !linked.has(n.id)) W(`node "${n.id}"`, '在图谱中是孤立的（没有 prereq/related 连接）'); });
}

(data.links || []).forEach((l, i) => { refNode(`links[${i}]`, l.from); refNode(`links[${i}]`, l.to); });
if (data.overview != null) {
  const ov = Array.isArray(data.overview) ? data.overview : data.overview.blocks;
  checkBlocks('overview', ov);
  if (!JSON.stringify(ov || []).match(/"type":"(layers|mermaid|html)"/)) W('overview', '架构总览建议至少包含一张架构图（layers / mermaid）');
} else W('overview', '没有 overview（架构总览），如果主题有整体架构，强烈建议提供');

const storylines = data.storylines || [];
if (!storylines.length) W('storylines', '没有主线导览。用一个贯穿全局的具体例子串起知识点，是最好的入门方式');
storylines.forEach((s, i) => {
  const w = `storylines[${i}]`;
  if (!isStr(s.title)) E(w, '缺少 title');
  if (!Array.isArray(s.steps) || !s.steps.length) return E(w, '缺少 steps');
  if (s.overview) checkMermaidCode(`${w}.overview`, String(s.overview));
  const n = s.example && isStr(s.example.code) ? s.example.code.split('\n').length : 0;
  s.steps.forEach((x, j) => {
    const sw = `${w}.steps[${j}]`;
    if (!isStr(x.title)) E(sw, '缺少 title');
    if (x.node) refNode(sw, x.node); else W(sw, '没有关联 node（读者无法从这一站深入）');
    wikiRefs(sw, x.md);
    (x.lines || []).forEach(l => { if (!n) W(sw, '设置了 lines 但主线没有 example'); else if (l < 1 || l > n) W(sw, `lines 行号 ${l} 超出 example 范围 1-${n}`); });
    checkBlocks(sw, x.blocks);
  });
});
if (Array.isArray(data.path)) {
  const seen = new Set();
  data.path.forEach((s, i) => (s.nodes || []).forEach(id => { refNode(`path[${i}]`, id); seen.add(id); }));
  nodes.forEach(n => { if (n.id && !seen.has(n.id)) W('path', `知识点 "${n.id}" 不在任何学习阶段中（会被放入"其他"）`); });
}

/* ---------------- 输出 ---------------- */
const tally = Object.entries(stats.blocks).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}×${v}`).join(' ');
console.log(`📚 ${meta.title || '(无标题)'}  —  ${groups.length} 个分组 · ${nodes.length} 个知识点 · ${storylines.length} 条主线 · ${stats.quiz} 道自测题`);
console.log(`🧱 内容块：${tally || '无'}`);
if (warns.length) { console.log(`\n💡 建议 (${warns.length})：`); warns.forEach(w => console.log('  - ' + w)); }
if (errors.length) { console.log(`\n❌ 错误 (${errors.length})：`); errors.forEach(e => console.log('  - ' + e)); }
if (errors.length || (strict && warns.length)) { console.log('\n构建中止，请修复后重试。'); process.exit(1); }

data.meta = { ...meta, generatedAt: new Date().toISOString() };
const tpl = await readFile(TEMPLATE, 'utf8');
const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const titleEsc = String(meta.title).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
if (!tpl.includes('/*__KNOWLEDGE_DATA__*/null')) { console.error('❌ 模板缺少数据占位符'); process.exit(1); }
const html = tpl.split('/*__KNOWLEDGE_DATA__*/null').join(json).split('__KM_TITLE__').join(titleEsc + ' · 知识图谱');
await writeFile(outPath, html, 'utf8');
console.log(`\n✅ 已生成 ${path.relative(process.cwd(), outPath)}  (${(html.length / 1024).toFixed(1)} KB)`);
