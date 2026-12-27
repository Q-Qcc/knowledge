# 数据文件 Schema

数据文件是一个 ES Module：`<主题>/<主题>.data.mjs`

```js
export default {
  meta: { ... },
  groups: [ ... ],
  nodes: [ ... ],
  overview: [ /* blocks */ ],     // 可选，架构总览页
  storylines: [ ... ],            // 可选（强烈建议），主线导览
  path: [ ... ],                  // 可选，手动指定学习阶段；不填则按 prereq 自动分层
  links: [ ... ],                 // 可选，图谱上额外的带标签连线
};
```

## meta
| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | ✓ | 稳定英文 id，用作 localStorage 键。**发布后不要改** |
| `title` | ✓ | 主题标题，如 `MySQL 原理全景` |
| `subtitle` | | 副标题 |
| `intro` | 建议 | Markdown，欢迎页和架构总览开头的导读 |

## groups
```js
{ id: 'server', name: 'Server 层', color: '#6366f1', desc: '连接、解析、优化、执行' }
```
`color` 可省略（自动分配）。分组顺序就是展示顺序。

## nodes
```js
{
  id: 'buffer-pool',             // 必填，[A-Za-z0-9_-]
  title: 'Buffer Pool',          // 必填
  group: 'innodb',               // 必填，groups 里的 id
  summary: 'InnoDB 在内存中缓存数据页的区域，读写都先经过它',  // 一句话
  hook: '为什么同一条 SQL 第二次执行快了 10 倍？',              // 引子问题（Markdown）
  difficulty: 2,                 // 1 入门 / 2 进阶 / 3 深入
  minutes: 15,                   // 预计学习时间
  tags: ['内存', '缓存'],
  prereq: ['innodb-arch'],       // 直接前置知识（图谱上画箭头 prereq → 本节点）
  related: ['redo-log'],         // 相关知识（虚线，无方向）
  blocks: [ /* 正文内容块，见下 */ ],
  takeaways: ['要点 1', '要点 2'],  // 要点回顾（支持行内 Markdown）
  quiz: [ /* 自测题，见下 */ ],
}
```

## quiz 自测题
题型按 `answer` 自动推断：
```js
{ q: '单选题干', options: ['A', 'B', 'C'], answer: 1, explain: '为什么选 B……' }
{ q: '多选题干', options: ['A', 'B', 'C', 'D'], answer: [0, 2], explain: '……' }
{ q: '判断题干', answer: false, explain: '……' }
```
`q` / `options` 支持行内 Markdown，`explain` 支持完整 Markdown。

## storylines 主线导览
```js
{
  title: '一条 SELECT 的奇幻漂流',
  intro: '我们跟着这条 SQL，从客户端一路走到磁盘再回来。',
  example: { lang: 'sql', code: `SELECT name FROM user WHERE id = 42;` },   // 左侧固定显示的示例
  overview: `flowchart LR\n A-->B`,       // 可选，mermaid 全流程图（折叠显示）
  steps: [
    {
      title: '连接器：你是谁？',
      node: 'connector',                   // 关联知识点，底部显示“深入学习”入口
      lines: [1],                          // 这一站高亮 example 的哪些行
      md: '客户端先通过 TCP 三次握手……',
      blocks: [ /* 任意内容块 */ ],
    },
  ],
}
```

## path（可选）
```js
[{ title: '打基础', desc: '先建立整体印象', nodes: ['arch', 'connector'] }, ...]
```

## links（可选）
```js
[{ from: 'redo-log', to: 'binlog', label: '两阶段提交' }]
```

---

# 内容块（blocks）

所有块都支持可选的 `title`（显示为小标题并进入页面目录）和 `caption`（图注，行内 Markdown）。
所有 Markdown 字段都支持 `[[node-id]]` 或 `[[node-id|显示文字]]` 链接到其他知识点，也支持 ```` ```mermaid ```` 代码块。

### md — Markdown 正文
```js
{ type: 'md', md: `**加粗**、列表、表格、代码块都可以` }
```

### section — 大章节标题
```js
{ type: 'section', title: '它是怎么工作的', md: '可选的导语' }
```

### callout — 提示框
`style`: `tip` 小技巧 · `warn` 常见误区 · `danger` 注意 · `key` 核心要点 · `analogy` 打个比方 · `info` 说明 · `question` 想一想
```js
{ type: 'callout', style: 'analogy', md: 'Buffer Pool 就像图书馆的借阅台……', label: '可选，覆盖默认标题' }
```

### mermaid — 流程图 / 时序图 / 状态图 / 类图 / ER 图 / 思维导图……
```js
{ type: 'mermaid', title: '执行流程', code: `
  flowchart LR
    A["客户端"] --> B["连接器"] --> C["解析器"]
    click B href "#/node/connector"
` }
```
- 节点可点击跳转：`click 节点ID href "#/node/<node-id>"`（仅 flowchart）。
- 含特殊字符的文字一律用双引号包裹；换行用 `<br/>`。
- 点击图可放大查看。

### layers — 分层架构图（可点击）★ 架构图首选
```js
{ type: 'layers', title: 'MySQL 架构', arrow: '↓', layers: [
  { name: '客户端', note: 'JDBC / CLI', items: ['应用程序', 'mysql 命令行'] },
  { name: 'Server 层', color: '#6366f1', items: [
      { label: '连接器', node: 'connector', desc: '认证 / 权限' },
      { label: '优化器', node: 'optimizer' },
  ]},
  { name: '存储引擎层', items: [{ label: 'InnoDB', node: 'innodb-arch' }, 'MyISAM'] },
]}
```
`items` 可以是字符串，或 `{label, node?, desc?}`；有 `node` 的方块可点击，并显示学习状态。

### steps — 分步演示（可自动播放）★ 讲流程首选
```js
{ type: 'steps', title: '一次页查找', interval: 3500,
  code: { lang: 'sql', code: `SELECT * FROM t\nWHERE id = 5;` },   // 可选：所有步骤共享的代码
  steps: [
    { title: '从根节点开始', md: '……', lines: [2], blocks: [ /* 可嵌套块 */ ], node: 'bplus' },
    { title: '下降到叶子', md: '……' },
  ]}
```
`lines` 会高亮共享代码的对应行，其余行变暗。

### code — 带注释的代码
```js
{ type: 'code', lang: 'sql', file: 'demo.sql', code: `...`, highlight: [2, 3],
  notes: [{ line: 2, text: '这里会走主键索引' }] }
```
鼠标悬停在注释上会高亮对应行。`lang` 使用 highlight.js 的语言名（sql、java、go、python、bash、yaml、json……）。

### table — 表格
```js
{ type: 'table', headers: ['隔离级别', '脏读', '不可重复读'], rows: [['RU', '✅', '✅'], ['RC', '❌', '✅']] }
```
单元格支持行内 Markdown。

### compare — 并排对比（2~4 列）
```js
{ type: 'compare', items: [
  { title: 'B+ 树', tag: 'InnoDB 默认', md: '可选说明', pros: ['范围查询快'], cons: ['写放大'], verdict: '适合 OLTP' },
  { title: 'Hash', pros: ['等值查询 O(1)'], cons: ['不支持范围'] },
]}
```

### cards — 概念卡片网格
```js
{ type: 'cards', cols: 3, items: [{ icon: '🔌', title: '连接器', md: '管理连接与权限', node: 'connector' }] }
```

### flip — 翻转记忆卡（点击翻面）
```js
{ type: 'flip', items: [{ front: '什么是回表？', back: '通过二级索引拿到主键后，再去聚簇索引查整行' }] }
```

### timeline — 时间线 / 演进史
```js
{ type: 'timeline', items: [{ time: '2010', title: 'MySQL 5.5', md: 'InnoDB 成为默认引擎' }] }
```

### tabs — 选项卡（多个视角 / 多种语言 / 多个版本）
```js
{ type: 'tabs', tabs: [{ label: 'Java', md: '…', blocks: [ ... ] }, { label: 'Go', blocks: [ ... ] }] }
```

### details — 折叠的“深入一点”
```js
{ type: 'details', summary: '源码层面发生了什么？', open: false, md: '…', blocks: [ ... ] }
```

### chart — Chart.js 图表（数据对比、性能曲线）
```js
{ type: 'chart', height: 280, config: {
  type: 'bar',
  data: { labels: ['内存', 'SSD', 'HDD'], datasets: [{ label: '随机读延迟 (μs)', data: [0.1, 100, 10000] }] },
  options: { scales: { y: { type: 'logarithmic' } } },
}}
```

### html — 自定义 HTML / SVG（最后手段）
```js
{ type: 'html', html: `<svg viewBox="0 0 400 120">...</svg>` }
```
可以使用 CSS 变量 `var(--accent)`、`var(--line)`、`var(--panel)`、`var(--fg)`、`var(--muted)` 以适配明暗主题。

### image — 外部图片
```js
{ type: 'image', src: 'https://…/arch.png', alt: '…' }
```
