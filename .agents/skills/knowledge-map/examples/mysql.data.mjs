/**
 * knowledge-map 示例数据：MySQL 核心原理（精简示范版）
 * 展示了分层架构、主线导览、多种可视化内容块、知识点互联与自测题的推荐写法。
 */
export default {
  meta: {
    id: 'mysql-demo',
    title: 'MySQL 核心原理',
    subtitle: '跟着一条 SELECT 和一条 UPDATE，看懂数据库内部发生了什么',
    intro: `
      学 MySQL 最怕把 **架构、索引、事务、日志、锁** 当成互不相关的孤立概念去背。
      本页用两条真实 SQL 把它们串成一张网：
      - 读路径：\`SELECT name FROM user WHERE id = 42\`（Server 层 → B+ 树 → Buffer Pool → MVCC）
      - 写路径：\`UPDATE user SET balance = balance - 100 WHERE id = 42\`（行锁 → Undo / Redo / Binlog 两阶段提交）
    `,
  },

  groups: [
    { id: 'server', name: 'Server 层', color: '#6366f1', desc: '连接、解析、优化、执行，与存储引擎无关' },
    { id: 'storage', name: 'InnoDB 存储与索引', color: '#0ea5e9', desc: '数据怎么存、怎么快查、内存怎么缓存' },
    { id: 'tx', name: '事务、锁与日志', color: '#10b981', desc: '并发不乱、宕机不丢的底层保障' },
  ],

  overview: [
    {
      type: 'callout',
      style: 'key',
      md: 'MySQL 采用经典的 **两层插件式架构**：上层 **Server 层** 负责“听懂 SQL 并制定计划”，下层 **存储引擎层** 负责“把数据存好并取出来”。点击下方任意模块可直接进入学习。',
    },
    {
      type: 'layers',
      title: 'MySQL 逻辑架构全景（点击模块深入）',
      arrow: '⇅',
      layers: [
        {
          name: '客户端层',
          note: 'JDBC / Go Driver / CLI',
          items: [
            { label: '应用程序 / 客户端', desc: '建立 TCP 连接并发送 SQL' },
          ],
        },
        {
          name: 'Server 层',
          color: '#6366f1',
          note: '跨存储引擎的公共能力',
          items: [
            { label: '连接器', node: 'connector', desc: 'TCP / 认证 / 权限' },
            { label: '解析器 & 优化器', node: 'parser-optimizer', desc: 'AST 与执行计划' },
            { label: '执行器', node: 'executor', desc: '鉴权并调用引擎接口' },
            { label: 'Binlog', node: 'redo-binlog', desc: '归档日志 / 主从复制' },
          ],
        },
        {
          name: 'InnoDB 存储引擎层',
          color: '#0ea5e9',
          note: '默认引擎，支持事务与行锁',
          items: [
            { label: 'Buffer Pool', node: 'buffer-pool', desc: '内存数据页缓存' },
            { label: 'B+ 树索引', node: 'bplus-tree', desc: '聚簇索引与二级索引' },
            { label: 'MVCC', node: 'mvcc', desc: '多版本并发读' },
            { label: '行锁 / 间隙锁', node: 'locks', desc: '并发写控制' },
            { label: 'Redo / Undo Log', node: 'redo-binlog', desc: '崩溃恢复与回滚' },
          ],
        },
        {
          name: '磁盘持久化层',
          color: '#64748b',
          note: '顺序写日志 + 刷脏页',
          items: ['表空间文件 (.ibd)', 'Redo Log 文件', 'Binlog 文件'],
        },
      ],
    },
    {
      type: 'mermaid',
      title: '读写核心链路对比',
      code: `
        flowchart LR
          C["客户端"] --> Conn["连接器"] --> Opt["解析与优化器"] --> Exec["执行器"]
          Exec -->|"读：先查内存页"| BP["Buffer Pool"]
          BP -->|"未命中再读盘"| Disk["B+ 树数据页 (.ibd)"]
          Exec -->|"写：先记日志 (WAL)"| Redo["Redo Log + Binlog"]
          Redo -.->|"后台异步刷脏"| Disk
          click Conn href "#/node/connector"
          click Opt href "#/node/parser-optimizer"
          click Exec href "#/node/executor"
          click BP href "#/node/buffer-pool"
          click Disk href "#/node/bplus-tree"
          click Redo href "#/node/redo-binlog"
      `,
      caption: '点击图中模块可跳转到对应知识点，点击空白处可放大查看',
    },
  ],

  storylines: [
    {
      title: '一条 SELECT 的奇幻漂流',
      intro: '从你按下回车开始，看看一条最普通的查询如何穿过 Server 层和 InnoDB，把结果带回给你。',
      example: {
        lang: 'sql',
        file: 'query.sql',
        code: `
          -- 客户端已登录并开始事务
          SELECT name, balance
          FROM user
          WHERE id = 42;
        `,
      },
      overview: `
        sequenceDiagram
          participant App as 客户端
          participant Conn as 连接器
          participant Planner as 解析与优化器
          participant Exec as 执行器
          participant InnoDB as InnoDB (Buffer Pool / B+树)
          App->>Conn: 1. 认证并复用长连接
          Conn->>Planner: 2. 词法/语法解析 + 选择主键索引
          Planner->>Exec: 3. 生成执行计划
          Exec->>InnoDB: 4. 请求主键 id=42 的记录
          InnoDB->>InnoDB: 5. 查 Buffer Pool → 沿 B+ 树定位 → MVCC 可见性判断
          InnoDB-->>Exec: 6. 返回数据行
          Exec-->>App: 7. 返回 name, balance
      `,
      steps: [
        {
          title: '连接器：先验身份，再给门禁卡',
          node: 'connector',
          lines: [1],
          md: `
            客户端和 MySQL 先完成 TCP 三次握手，接着 **连接器** 校验用户名、密码，并把该用户的权限一次性读出来缓存到当前连接里。

            因为建连成本高，线上应用通常使用 **连接池（长连接）** 复用它。
          `,
          blocks: [
            { type: 'callout', style: 'warn', md: 'MySQL 8.0 已**彻底移除查询缓存（Query Cache）**，不要再以为 SELECT 会先去查查询缓存。' },
          ],
        },
        {
          title: '解析器与优化器：读懂 SQL，挑最省力的路',
          node: 'parser-optimizer',
          lines: [2, 3, 4],
          md: `
            1. **解析器**把字符串拆成 Token，生成语法树（AST），确认 \`SELECT\`、\`FROM user\`、\`WHERE id = 42\` 语法没毛病。
            2. **优化器**估算不同执行方案的成本（CPU + 磁盘 I/O）：这里 \`id\` 是主键，走主键聚簇索引只需 3 次左右页查找，比全表扫描快几个数量级，于是敲定使用 \`PRIMARY\` 索引。
          `,
        },
        {
          title: '执行器：核对表权限，调引擎接口',
          node: 'executor',
          lines: [2, 3],
          md: `
            执行器先检查你对 \`user\` 表有没有 \`SELECT\` 权限，然后按优化器的计划，调用 InnoDB 的接口：“帮我取 \`id = 42\` 这条记录”。

            Server 层不关心数据在磁盘上怎么排布，一切通过统一的**存储引擎 API**完成。
          `,
        },
        {
          title: 'Buffer Pool：先看内存里有没有',
          node: 'buffer-pool',
          lines: [4],
          md: `
            InnoDB 读写数据的最小单位是 **16KB 的数据页（Page）**，而不是单行。

            它会先在内存的 **Buffer Pool** 里找目标页：
            - **命中**：直接内存读取（纳秒级）；
            - **未命中**：从磁盘把整页 16KB 读入 Buffer Pool，再用改进 LRU 链表管理淘汰。
          `,
        },
        {
          title: 'B+ 树：3 步精准定位 id = 42',
          node: 'bplus-tree',
          lines: [4],
          md: `
            沿着 \`user\` 表的**聚簇索引 B+ 树**从根节点一路二分查找：
            根节点（常驻内存） → 中间分支节点 → 叶子节点数据页，再在页内通过页目录（Page Directory）二分定位到 \`id = 42\` 的完整行记录。

            因为主键索引的叶子节点直接存着整行数据（含 \`name\` 和 \`balance\`），这次查询**不需要回表**。
          `,
        },
        {
          title: 'MVCC：这条记录对我可见吗？',
          node: 'mvcc',
          lines: [2, 4],
          md: `
            如果此时恰好有另一个事务正在修改 \`id = 42\` 的余额但还没提交，当前 \`SELECT\` 既不能读到未提交的脏数据，也不该被写事务阻塞。

            InnoDB 通过 **ReadView + Undo Log 版本链**判断可见性：如果最新版本不可见，就顺着 \`roll_pointer\` 往回找一个对你可见的历史快照返回。
          `,
        },
      ],
    },
    {
      title: '一条 UPDATE 如何做到宕机不丢？',
      intro: '读数据可以只看内存，但写数据如果断电丢了就是严重事故。看看 InnoDB 如何靠锁和双日志保证安全与高性能。',
      example: {
        lang: 'sql',
        file: 'update.sql',
        code: `
          BEGIN;
          UPDATE user
          SET balance = balance - 100
          WHERE id = 42;
          COMMIT;
        `,
      },
      steps: [
        {
          title: '先定位并加排他行锁',
          node: 'locks',
          lines: [2, 4],
          md: `
            执行器先通过 [[bplus-tree]] 找到 \`id = 42\`，InnoDB 在该主键索引记录上加 **排他锁（X 锁）**，防止其他事务同时修改同一行造成更新丢失。
          `,
        },
        {
          title: '记录 Undo Log 并改内存页',
          node: 'mvcc',
          lines: [3],
          md: `
            修改前，先把旧值写入 **Undo Log**（既用于 \`ROLLBACK\` 回滚，也为并发读提供 [[mvcc|MVCC]] 历史版本）。

            然后直接在 [[buffer-pool|Buffer Pool]] 里修改数据页——此时内存页比磁盘新，称为**脏页（Dirty Page）**，并不急着随机写磁盘。
          `,
        },
        {
          title: '两阶段提交：Redo Log 与 Binlog 对齐',
          node: 'redo-binlog',
          lines: [5],
          md: `
            为什么不直接刷脏页？因为随机磁盘 I/O 太慢；改用 **WAL（Write-Ahead Logging）** 把修改**顺序追加**到日志里就快得多：
            1. InnoDB 写 **Redo Log**，状态置为 \`prepare\`；
            2. Server 层写 **Binlog** 并刷盘；
            3. InnoDB 把 Redo Log 标记为 \`commit\`，事务提交成功！
          `,
        },
      ],
    },
  ],

  path: [
    { title: '第一阶段：请求怎么进门（Server 层）', desc: '先搞清 SQL 在进入存储引擎前经历了什么', nodes: ['connector', 'parser-optimizer', 'executor'] },
    { title: '第二阶段：数据怎么存和查（InnoDB 核心）', desc: '理解为什么索引快、为什么内存缓冲至关重要', nodes: ['bplus-tree', 'buffer-pool'] },
    { title: '第三阶段：并发与容灾（事务、锁、日志）', desc: '掌握高并发不乱、断电不丢的底层机制', nodes: ['mvcc', 'locks', 'redo-binlog'] },
  ],

  links: [
    { from: 'bplus-tree', to: 'locks', label: '锁加在索引记录上' },
    { from: 'buffer-pool', to: 'redo-binlog', label: '脏页靠 Redo 兜底' },
  ],

  nodes: [
    {
      id: 'connector',
      title: '连接器与连接池',
      group: 'server',
      summary: '负责建立客户端连接、校验身份与权限，并在连接生命周期内维护会话状态。',
      hook: '管理员刚用 `REVOKE` 撤销了某账号的权限，为什么它已经连上的会话还能继续查数据？',
      difficulty: 1,
      minutes: 10,
      tags: ['Server层', 'TCP', '长连接'],
      prereq: [],
      related: ['executor'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '连接器就像大楼前台：你进门时刷身份证查权限，拿到一张**门禁卡**；之后在楼里刷这张卡就行，直到你离开大楼重新领卡，前台改了系统权限才会对你生效。',
        },
        {
          type: 'steps',
          title: '一次建连的三件事',
          steps: [
            { title: 'TCP 握手', md: '客户端与 MySQL 服务端（默认 3306 端口）完成 TCP 三次握手。' },
            { title: '身份认证', md: '校验用户名、密码与允许登录的主机（Host）。失败直接返回 `Access denied`。' },
            { title: '加载权限并驻留', md: '从权限表读取该用户的全部权限并**缓存在当前连接对象中**，后续鉴权都以这份快照为准。' },
          ],
        },
        {
          type: 'compare',
          title: '长连接 vs 短连接',
          items: [
            {
              title: '长连接（推荐）',
              tag: '连接池',
              pros: ['省去反复 TCP 握手与认证开销', '高并发下吞吐量显著更高'],
              cons: ['连接占用内存不会立刻释放，太久不清理可能导致 OOM'],
              verdict: '配合连接池使用，并定期断开重建或执行 `mysql_reset_connection`',
            },
            {
              title: '短连接',
              tag: '用完即断',
              pros: ['内存释放及时', '服务端并发连接数低'],
              cons: ['每次 SQL 都要建连，延迟高、易触发端口耗尽'],
              verdict: '仅适合极低频的运维脚本',
            },
          ],
        },
        {
          type: 'callout',
          style: 'warn',
          md: '空闲连接默认 8 小时（`wait_timeout`）后会被服务端自动断开；所以业务侧连接池一定要配置保活检测或小于 `wait_timeout` 的最大存活时间。',
        },
      ],
      takeaways: [
        '连接器在建连时一次性拉取权限；已建立的连接不会立即感知权限变更。',
        '线上应使用连接池复用长连接，但要注意连接泄漏与内存缓慢增长。',
        'MySQL 8.0 已彻底移除查询缓存，不要把它算在现代 MySQL 的执行链路里。',
      ],
      quiz: [
        {
          q: 'DBA 给一个在线账号新增了某张表的查询权限，该账号**已有**的长连接能立刻查到这张表吗？',
          answer: false,
          explain: '权限在建连时读入连接会话缓存，已有连接需要重新建立连接后才会拿到最新权限。',
        },
        {
          q: '线上全部使用长连接且几乎从不断开，最容易遇到什么问题？',
          options: ['SQL 语法解析变慢', 'MySQL 进程内存持续上涨甚至触发 OOM', '索引失效', 'Binlog 停止写入'],
          answer: 1,
          explain: 'MySQL 执行过程中临时申请的内存挂在连接对象上，通常在连接断开时才彻底释放，长期不断开会导致内存越积越多。',
        },
      ],
    },

    {
      id: 'parser-optimizer',
      title: '解析器与优化器',
      group: 'server',
      summary: '解析器把 SQL 变成抽象语法树，优化器基于成本模型挑选最优索引与连接顺序。',
      hook: '明明建了索引，为什么 MySQL 有时候偏偏不走，宁愿全表扫描？',
      difficulty: 2,
      minutes: 15,
      tags: ['AST', 'CBO', 'EXPLAIN'],
      prereq: ['connector'],
      related: ['bplus-tree', 'executor'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '解析器像**翻译官**，确认你的话语法通顺并转成内部指令；优化器像**导航软件**，计算多条路线的综合耗时（距离 + 堵车），挑一条总成本最低的路线。',
        },
        {
          type: 'mermaid',
          title: '从 SQL 字符串到执行计划',
          code: `
            flowchart LR
              SQL["SQL 文本"] --> Lex["词法分析<br/>识别关键字/表名/列名"]
              Lex --> Syn["语法分析<br/>生成 AST"]
              Syn --> Pre["预处理器<br/>检查表和列是否存在"]
              Pre --> Opt["基于成本的优化器 (CBO)<br/>结合统计信息估算 Cost"]
              Opt --> Plan["最优执行计划"]
          `,
        },
        {
          type: 'code',
          lang: 'sql',
          title: '用 EXPLAIN 偷看优化器的决定',
          code: `
            EXPLAIN SELECT name, balance
            FROM user
            WHERE id = 42;
          `,
          highlight: [1, 3],
          notes: [
            { line: 1, text: '重点看输出里的 `type`（访问类型）、`key`（实际用到的索引）、`rows`（预估扫描行数）和 `Extra`。' },
            { line: 3, text: '主键等值查询通常对应 `type = const`，是最快的级别之一。' },
          ],
        },
        {
          type: 'table',
          title: 'EXPLAIN 常见 type 性能从好到差',
          headers: ['type', '含义', '典型场景'],
          rows: [
            ['`const`', '最多匹配 1 行，直接定位', '主键或唯一索引的常量等值查询'],
            ['`ref`', '非唯一索引等值匹配', '普通二级索引 `WHERE city = \'上海\'`'],
            ['`range`', '索引范围扫描', '`BETWEEN`、`>`、`IN (...)`'],
            ['`index`', '扫描整棵索引树', '覆盖索引但无有效过滤条件'],
            ['`ALL`', '全表扫描（逐行读聚簇索引）', '没有可用索引，或优化器认为走索引回表成本更高'],
          ],
        },
        {
          type: 'callout',
          style: 'tip',
          md: '为什么有时“有索引却不走”？如果二级索引筛选出的行数太多（例如超过全表 20%~30%），**回表随机读**的成本反而高于直接**顺序全表扫描**，优化器就会主动放弃索引。',
        },
      ],
      takeaways: [
        '解析器负责词法/语法分析（报错 `You have an error in your SQL syntax` 就来自这里）。',
        'MySQL 优化器是**基于成本（CBO）**的，依赖采样统计信息估算 I/O 与 CPU 成本。',
        '优化器选错索引时，先看 `EXPLAIN`，再检查统计信息是否过期（`ANALYZE TABLE`）或 SQL 写法是否破坏了索引。',
      ],
      quiz: [
        {
          q: '下列哪种情况最可能导致优化器有二级索引却选择全表扫描？',
          options: [
            '使用了 `SELECT *` 且过滤条件命中了表里 60% 的行',
            '查询条件是主键等值查询 `WHERE id = 1`',
            '关闭了查询缓存',
            '使用了长连接',
          ],
          answer: 0,
          explain: '命中 60% 的行意味着大量随机回表，成本高于直接顺序扫描聚簇索引，优化器会选择全表扫描。',
        },
        {
          q: '如果 SQL 里把表名写错了（表不存在），报错发生在哪个阶段？',
          options: ['连接器', '词法分析', '预处理器 / 解析阶段', 'InnoDB 存储引擎'],
          answer: 2,
          explain: '词法和语法只校验 SQL 结构，表和列是否存在由解析后的预处理器校验元数据确认。',
        },
      ],
    },

    {
      id: 'executor',
      title: '执行器与引擎接口',
      group: 'server',
      summary: '核对操作权限，按执行计划循环调用存储引擎提供的统一接口读写数据。',
      hook: '为什么同一套 MySQL Server 可以同时支持 InnoDB、MyISAM、Memory 等完全不同的存储引擎？',
      difficulty: 1,
      minutes: 8,
      tags: ['Server层', 'Handler API'],
      prereq: ['parser-optimizer'],
      related: ['buffer-pool'],
      blocks: [
        {
          type: 'md',
          md: '答案在于**抽象接口（Handler API）**。执行器不需要知道数据是存在 B+ 树里还是哈希表里，它只管按计划调用引擎暴露的标准方法：取第一行、取下一行、按索引查找、写入一行……',
        },
        {
          type: 'steps',
          title: '执行器如何驱动一次查询',
          steps: [
            { title: '二次权限校验', md: '确认当前用户对目标表和列有对应的 `SELECT / UPDATE` 权限（结合 [[connector]] 缓存的权限信息）。' },
            { title: '打开表并调引擎接口', md: '根据表的定义找到对应引擎（如 InnoDB），按 [[parser-optimizer]] 给出的执行计划调用 `ha_index_read_map` 等接口。' },
            { title: '循环过滤与收集结果', md: '引擎每返回一行，执行器检查剩余 `WHERE` 条件；满足就加入结果集，直到引擎告知没有更多行。' },
          ],
        },
        {
          type: 'callout',
          style: 'key',
          md: '慢查询日志里的 `rows_examined`（扫描行数），很多时候就是**执行器调用引擎取行的次数**；但像索引下推（ICP）等优化会在引擎内部先过滤掉一批行，从而减少引擎与执行器之间的交互次数。',
        },
      ],
      takeaways: [
        '执行器是 Server 层与存储引擎层之间的桥梁，通过统一 Handler API 实现引擎可插拔。',
        '表级/列级权限检查在执行器（及打开表阶段）完成。',
      ],
      quiz: [
        {
          q: '关于执行器与存储引擎的分工，哪项说法正确？',
          options: [
            '执行器直接读写磁盘上的 `.ibd` 文件',
            '执行器按执行计划调用存储引擎 API，不关心底层物理存储格式',
            '优化器位于 InnoDB 存储引擎内部',
            '一个 MySQL 实例里所有表必须使用同一种存储引擎',
          ],
          answer: 1,
          explain: '物理文件由存储引擎管理，Server 层执行器只调用标准引擎接口；同一实例的不同表可以使用不同引擎。',
        },
      ],
    },

    {
      id: 'bplus-tree',
      title: 'B+ 树与聚簇索引',
      group: 'storage',
      summary: 'InnoDB 用矮胖的 B+ 树组织数据，把千万级查询压进 3 次磁盘 I/O 以内。',
      hook: '为什么数据库索引偏偏选了 B+ 树，而不用内存里常见的哈希表或红黑树？',
      difficulty: 2,
      minutes: 20,
      tags: ['索引', '数据结构', '回表'],
      prereq: ['parser-optimizer'],
      related: ['buffer-pool', 'locks'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '磁盘读一次非常慢（相当于跑一趟图书馆）。红黑树每层只分 2 叉，1000 万条数据要跑 24 趟；**B+ 树每页塞上千个路标**，3 趟就能精准找到任何一本书，而且最底层书架按编号连成一条走廊，适合成排搬书（范围查询）。',
        },
        {
          type: 'chart',
          title: '存储介质随机读延迟对比（对数刻度）',
          height: 240,
          config: {
            type: 'bar',
            data: {
              labels: ['内存 (RAM)', 'NVMe SSD', 'SATA SSD', '机械硬盘 (HDD)'],
              datasets: [
                {
                  label: '典型随机读延迟 (微秒 μs)',
                  data: [0.1, 20, 100, 10000],
                  backgroundColor: ['#10b981', '#0ea5e9', '#6366f1', '#ef4444'],
                },
              ],
            },
            options: {
              scales: { y: { type: 'logarithmic' } },
              plugins: { legend: { display: false } },
            },
          },
          caption: '内存与磁盘存在 2~5 个数量级的速度鸿沟，减少磁盘 I/O 次数是数据库数据结构设计的第一原则',
        },
        {
          type: 'mermaid',
          title: '聚簇索引 vs 二级索引（以及什么是回表）',
          code: `
            flowchart TB
              subgraph Secondary["二级索引 idx_name (按 name 排序)"]
                S1["非叶子页：索引键 + 页指针"] --> S2["叶子页：name='Alice' → 主键 id=42"]
              end
              subgraph Cluster["聚簇索引 PRIMARY (按 id 排序)"]
                P1["非叶子页：id 范围 + 页指针"] --> P2["叶子页：id=42 | name='Alice' | balance=500"]
              end
              S2 -.->|"回表：拿主键 id=42 再查一次聚簇索引"| P1
          `,
        },
        {
          type: 'compare',
          title: '索引数据结构取舍',
          items: [
            {
              title: 'B+ 树',
              tag: 'InnoDB 主力',
              pros: ['树高极低（3 层可存千万行）', '叶子节点双向链表，范围查询和排序极快', '非叶子不存数据，单页扇出更大'],
              cons: ['随机主键插入易引发页分裂'],
              verdict: '综合能力最均衡，适合磁盘型通用数据库',
            },
            {
              title: '哈希表',
              pros: ['等值查询 O(1)'],
              cons: ['不支持范围查询（>、<、BETWEEN）和 ORDER BY', '不支持联合索引最左前缀'],
              verdict: '适合精确 KV 查找（InnoDB 内部用自适应哈希索引做补充）',
            },
            {
              title: '红黑树 / 二叉树',
              pros: ['内存里实现简单、增删稳定'],
              cons: ['每个节点最多 2 个分支，百万数据树高 ~20 层，磁盘 I/O 不可接受'],
              verdict: '适合纯内存结构，不适合磁盘存储',
            },
          ],
        },
        {
          type: 'flip',
          title: '高频概念翻翻卡（点击翻面自测）',
          items: [
            { front: '什么是**覆盖索引**？', back: '你要查的所有列都在当前二级索引里（例如 `SELECT id, name FROM user WHERE name = \'Alice\'`），**无需回表**。' },
            { front: '为什么推荐用**自增主键**而非随机 UUID？', back: '自增主键顺序追加写，几乎不触发**页分裂**，页填充率高；且主键越短，所有二级索引叶子节点占用的空间就越小。' },
            { front: '什么是**最左前缀原则**？', back: '联合索引 `(a, b, c)` 先按 `a` 排、再按 `b`、再按 `c`。查询必须从 `a` 开始连续匹配，遇到范围条件（`>`、`<`）后右侧列通常无法继续用于索引查找。' },
          ],
        },
      ],
      takeaways: [
        'B+ 树非叶子节点只存键值与指针，单页 16KB 可容纳上千指针，3 层即可支撑千万级数据。',
        'InnoDB 表数据本身就是按主键组织的聚簇索引；二级索引叶子存的是主键值。',
        '善用**覆盖索引**和**最左前缀原则**，可以大幅减少回表与扫描行数。',
      ],
      quiz: [
        {
          q: '表 `user(id PK, name, age, balance)` 上建了联合索引 `idx_name_age(name, age)`，下面哪条查询**不需要回表**？',
          options: [
            '`SELECT * FROM user WHERE name = \'Alice\'`',
            '`SELECT id, name, age FROM user WHERE name = \'Alice\'`',
            '`SELECT name, balance FROM user WHERE name = \'Alice\'`',
            '`SELECT balance FROM user WHERE age = 20`',
          ],
          answer: 1,
          explain: '二级索引 `idx_name_age` 的叶子节点包含 `(name, age, id)`，选项 B 需要的三列全部在索引中，构成覆盖索引，无需回表。',
        },
        {
          q: '相比 B 树（非叶子节点也存整行数据），B+ 树在磁盘数据库中的核心优势有哪些？（多选）',
          options: [
            '非叶子节点不存行数据，单页能放更多索引键，树更矮、I/O 更少',
            '叶子节点通过指针相连，范围查询不用反复回溯上层节点',
            '每次查询的路径长度稳定（都落到叶子节点）',
            '完全不需要占磁盘空间',
          ],
          answer: [0, 1, 2],
          explain: '前三条正是 B+ 树胜过 B 树的经典原因；B+ 树当然仍需占用磁盘空间。',
        },
      ],
    },

    {
      id: 'buffer-pool',
      title: 'Buffer Pool 内存缓冲池',
      group: 'storage',
      summary: 'InnoDB 在内存中开辟的数据页缓存区，读写都在这里完成，用改进 LRU 防止全表扫描污染缓存。',
      hook: '平时接口 2ms 响应，为什么跑了一次凌晨的离线全表导出，线上核心查询突然全变慢了？',
      difficulty: 2,
      minutes: 15,
      tags: ['内存', 'LRU', '脏页'],
      prereq: ['bplus-tree'],
      related: ['redo-binlog'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: 'Buffer Pool 像你的**书桌**：常用的书放桌上随手翻，不常用的放书架（磁盘）。如果有人抱来一箱只翻一次的旧报纸全堆桌上，会把你的常用工具书全挤掉——这就是“缓存污染”。',
        },
        {
          type: 'mermaid',
          title: 'InnoDB 改进型 LRU 链表（冷热分区）',
          code: `
            flowchart LR
              subgraph Young["热数据区 Young (~63%)"]
                Y1["高频热点页"] --- Y2["热区尾部"]
              end
              subgraph Old["冷数据区 Old (~37%)"]
                O1["midpoint 新页入口"] --- O2["待淘汰页"]
              end
              New["磁盘新读入的页"] -->|"先插到 midpoint"| O1
              O1 -->|"停留超过 1 秒后再次被访问才晋升"| Y1
              Y2 --- O1
          `,
          caption: '默认 `innodb_old_blocks_pct = 37`，`innodb_old_blocks_time = 1000ms`',
        },
        {
          type: 'cards',
          title: 'Buffer Pool 里的三条核心链表',
          cols: 3,
          items: [
            { icon: '🆓', title: 'Free List', md: '记录还有哪些**空闲缓存页**可以直接装入新数据。' },
            { icon: '🔥', title: 'LRU List', md: '管理已使用的页，按冷热分区决定内存满时**淘汰谁**。' },
            { icon: '✏️', title: 'Flush List', md: '串起所有被修改过但尚未写回磁盘的**脏页**，供后台线程批量刷盘。' },
          ],
        },
        {
          type: 'callout',
          style: 'tip',
          md: '在专用数据库服务器上，通常建议把 `innodb_buffer_pool_size` 设为物理内存的 **60% ~ 80%**，让热数据和热点索引尽可能常驻内存。',
        },
      ],
      takeaways: [
        'InnoDB 以 **16KB 页**为单位缓存数据，读先查 Buffer Pool，写也是先改 Buffer Pool 变成脏页。',
        '改进 LRU 通过 **Young / Old 分区 + 1 秒晋升门槛**，避免全表扫描和预读把真正的热点数据挤出内存。',
        '脏页由后台线程异步刷盘，崩溃安全靠 [[redo-binlog|Redo Log]] 兜底。',
      ],
      quiz: [
        {
          q: 'InnoDB 的 LRU 链表把新从磁盘读入的页放到哪里？',
          options: ['直接放到链表最头部（最热位置）', '放到链表尾部', '放到 Young 区与 Old 区交界的 midpoint（冷区头部）', '放到 Flush List'],
          answer: 2,
          explain: '新页先放进 Old 区头部，只有停留超过 `innodb_old_blocks_time`（默认 1s）后再次被访问，才会晋升到 Young 区头部，从而防住全表扫描污染缓存。',
        },
        {
          q: '修改一行数据时，InnoDB 会同步把对应的 16KB 数据页立刻刷回 `.ibd` 磁盘文件。',
          answer: false,
          explain: '同步随机刷数据页太慢；InnoDB 先改 Buffer Pool 标为脏页，靠顺序写 Redo Log 保证持久性，再由后台异步批量刷脏页。',
        },
      ],
    },

    {
      id: 'mvcc',
      title: 'MVCC 与事务隔离级别',
      group: 'tx',
      summary: '通过隐藏字段、Undo Log 版本链和 ReadView，让普通 SELECT 不加锁也能读到一致的历史快照。',
      hook: '事务 A 正在改某行数据还没提交，事务 B 去 `SELECT` 这行——为什么 B 既不会被卡住，也不会读到半成品？',
      difficulty: 3,
      minutes: 20,
      tags: ['事务', '隔离级别', 'Undo Log', 'ReadView'],
      prereq: ['bplus-tree'],
      related: ['locks', 'redo-binlog'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: 'MVCC 就像 **Git 历史提交**：你在某个时间点拍了一张快照（ReadView），即使别人后来又提交了新版本，你依然可以顺着提交链（Undo Log）看到你拍快照时该看到的那个版本，读写互不挡道。',
        },
        {
          type: 'mermaid',
          title: '行记录隐藏列与 Undo Log 版本链',
          code: `
            flowchart LR
              Cur["当前最新行<br/>balance=400<br/>trx_id=102"] -->|"roll_pointer"| U1["Undo 版本 1<br/>balance=500<br/>trx_id=100"]
              U1 -->|"roll_pointer"| U2["Undo 版本 2<br/>balance=800<br/>trx_id=85"]
          `,
          caption: '每行隐藏了 `trx_id`（最近修改它的事务 ID）和 `roll_pointer`（指向上一个历史版本）',
        },
        {
          type: 'table',
          title: '四种标准隔离级别对比',
          headers: ['隔离级别', '脏读', '不可重复读', '幻读', 'InnoDB 实现要点'],
          rows: [
            ['读未提交 (RU)', '可能', '可能', '可能', '直接读最新行，不走 ReadView'],
            ['读已提交 (RC)', '避免', '可能', '可能', '**每条 SELECT** 都重新生成一次 ReadView'],
            ['可重复读 (RR · 默认)', '避免', '避免', '快照读避免 / 当前读靠间隙锁', '**整个事务第一次 SELECT** 生成 ReadView 并复用'],
            ['串行化 (Serializable)', '避免', '避免', '避免', '普通 SELECT 也隐式加共享锁'],
          ],
        },
        {
          type: 'details',
          summary: 'ReadView 判断可见性的 4 条规则（点击展开）',
          md: `
            ReadView 里记录了创建瞬间**活跃（未提交）的事务 ID 列表** \`m_ids\`、其中的最小值 \`min_trx_id\`、以及系统下一个待分配的 \`max_trx_id\`。拿到某版本的 \`trx_id\` 时：
            1. \`trx_id == creator_trx_id\`：我自己改的，**可见**；
            2. \`trx_id < min_trx_id\`：在我拍快照前早就提交了，**可见**；
            3. \`trx_id >= max_trx_id\`：在我拍快照后才开启的事务，**不可见**；
            4. 落在 \`[min_trx_id, max_trx_id)\` 之间：如果在 \`m_ids\` 里说明当时还没提交（**不可见**），不在说明已提交（**可见**）。

            不可见就顺着 \`roll_pointer\` 继续往前找，直到找到可见版本。
          `,
        },
        {
          type: 'callout',
          style: 'warn',
          md: 'MVCC 只作用于**快照读**（普通 `SELECT`）。如果是 `SELECT ... FOR UPDATE`、`UPDATE`、`DELETE`，属于**当前读**，会读最新已提交数据并加[[locks|锁]]。',
        },
      ],
      takeaways: [
        'MVCC 由 **隐藏列（trx_id / roll_pointer）+ Undo Log 版本链 + ReadView** 共同实现，做到读写不阻塞。',
        'RC 与 RR 的核心区别，在于 **ReadView 的生成时机**：RC 每条语句建一个，RR 整个事务复用第一个。',
        '长事务会拖住旧的 ReadView，导致大量 Undo Log 无法清理，引发磁盘膨胀和查询变慢。',
      ],
      quiz: [
        {
          q: '在 InnoDB 中，读已提交（RC）和可重复读（RR）在 MVCC 实现上的最核心区别是什么？',
          options: [
            'RC 不用 Undo Log，RR 才用',
            'RC 每次快照读都生成新 ReadView，RR 在事务第一次快照读时生成并复用',
            'RR 对普通 SELECT 也加排他锁',
            'RC 不支持事务回滚',
          ],
          answer: 1,
          explain: '正是因为 RR 复用同一个 ReadView，后续提交的其他事务对它不可见，从而实现可重复读。',
        },
        {
          q: '以下哪些语句在 InnoDB 中属于“当前读”（会加锁而不是只读 MVCC 快照）？（多选）',
          options: [
            '`SELECT * FROM user WHERE id = 42`',
            '`SELECT * FROM user WHERE id = 42 FOR UPDATE`',
            '`UPDATE user SET balance = 0 WHERE id = 42`',
            '`DELETE FROM user WHERE id = 42`',
          ],
          answer: [1, 2, 3],
          explain: '普通 SELECT 是快照读；带锁读（FOR UPDATE / LOCK IN SHARE MODE）以及 UPDATE / DELETE 都是当前读。',
        },
      ],
    },

    {
      id: 'locks',
      title: '行锁、间隙锁与死锁',
      group: 'tx',
      summary: 'InnoDB 的行锁加在索引记录上；在 RR 级别下通过临键锁（Next-Key Lock）锁住间隙以防止当前读幻读。',
      hook: '为什么一条看起来只改一行的 `UPDATE`，有时候却把整张表其他不相关的写入也给堵死了？',
      difficulty: 3,
      minutes: 15,
      tags: ['行锁', 'Gap Lock', '死锁'],
      prereq: ['bplus-tree', 'mvcc'],
      related: ['redo-binlog'],
      blocks: [
        {
          type: 'callout',
          style: 'danger',
          md: '**InnoDB 的行锁是加在索引上的！** 如果 `UPDATE / DELETE` 的 `WHERE` 条件没有命中任何索引，InnoDB 只能扫描聚簇索引并把**所有记录和间隙都锁上**，效果等同于锁表。',
        },
        {
          type: 'cards',
          title: 'InnoDB 三种核心行级锁',
          cols: 3,
          items: [
            { icon: '🔒', title: '记录锁 (Record Lock)', md: '只锁住**某一条**具体的索引记录本身，例如主键等值更新 `WHERE id = 42`。' },
            { icon: '↔️', title: '间隙锁 (Gap Lock)', md: '锁住两条索引记录**之间的空隙**（不含记录本身），阻止其他事务往缝隙里 `INSERT` 新行。' },
            { icon: '🔐', title: '临键锁 (Next-Key Lock)', md: '**记录锁 + 间隙锁**（左开右闭区间 `(a, b]`），是 RR 级别下的默认加锁单位，用来防当前读幻读。' },
          ],
        },
        {
          type: 'mermaid',
          title: '典型死锁场景（循环等待）',
          code: `
            sequenceDiagram
              participant T1 as 事务 A
              participant T2 as 事务 B
              T1->>T1: 锁住 id = 1
              T2->>T2: 锁住 id = 2
              T1-->>T2: 请求锁 id = 2（等待 B 释放）
              T2-->>T1: 请求锁 id = 1（等待 A 释放 → 死锁！）
              Note over T1,T2: InnoDB 死锁检测介入，回滚代价较小的事务
          `,
        },
        {
          type: 'callout',
          style: 'tip',
          md: '降低死锁和锁冲突的实战原则：**① 尽量用索引精准定位；② 保持事务短小，别在事务里调远程 RPC；③ 多行更新约定统一的加锁顺序（如按主键升序）**。',
        },
      ],
      takeaways: [
        'InnoDB 行锁加在索引上，无索引条件更新极易退化为全表加锁。',
        'RR 隔离级别下靠 Next-Key Lock 锁住区间防止当前读幻读；RC 级别没有间隙锁。',
        'InnoDB 默认开启死锁检测，发现环路会主动回滚其中一个事务，业务需做好幂等重试。',
      ],
      quiz: [
        {
          q: '在可重复读（RR）下，`UPDATE user SET balance = 0 WHERE phone = \'1380000\'` 中 `phone` 列**没有索引**，会发生什么？',
          options: [
            '只锁住匹配到的那一行',
            '不加任何锁',
            '扫描聚簇索引并锁住所有记录与间隙，极大阻塞并发写',
            '报错拒绝执行',
          ],
          answer: 2,
          explain: 'InnoDB 行锁加在索引上，没有索引只能全表扫描聚簇索引，在 RR 下会对扫描到的所有记录和间隙加锁。',
        },
        {
          q: '间隙锁（Gap Lock）本身之间会互相冲突吗？',
          answer: false,
          explain: '间隙锁的目的是阻止“往间隙里插入新记录”，两个事务可以同时对同一段间隙持有间隙锁；真正会阻塞的是向该间隙插入数据的插入意向锁。',
        },
      ],
    },

    {
      id: 'redo-binlog',
      title: 'Redo Log、Binlog 与两阶段提交',
      group: 'tx',
      summary: 'WAL 让随机写变顺序写，两阶段提交保证 InnoDB 的崩溃恢复日志与 Server 层的归档复制日志永远一致。',
      hook: '既然 MySQL 已经有 Binlog 了，为什么 InnoDB 还要多此一举再写一份 Redo Log？',
      difficulty: 3,
      minutes: 20,
      tags: ['WAL', '崩溃恢复', '两阶段提交', '主从复制'],
      prereq: ['buffer-pool'],
      related: ['mvcc', 'locks'],
      blocks: [
        {
          type: 'compare',
          title: 'Redo Log vs Binlog',
          items: [
            {
              title: 'Redo Log（重做日志）',
              tag: 'InnoDB 特有',
              pros: ['物理日志：记录“某个页做了什么改动”，具备 **崩溃恢复（Crash-Safe）** 能力', '固定大小循环写，顺序 I/O 极快'],
              cons: ['会被覆盖，不能用于全量归档或主从同步'],
              verdict: '保证断电后 Buffer Pool 里没来得及刷盘的脏页不丢失',
            },
            {
              title: 'Binlog（归档日志）',
              tag: 'Server 层共有',
              pros: ['逻辑日志：记录语句或行变更，追加写不覆盖', '支持**主从复制**与**按时间点恢复（PITR）**'],
              cons: ['不知道哪些脏页已落盘，本身不具备 InnoDB 崩溃恢复能力'],
              verdict: '负责数据归档、备份恢复和主从同步',
            },
          ],
        },
        {
          type: 'mermaid',
          title: '两阶段提交（2PC）时序',
          code: `
            sequenceDiagram
              participant Exec as 执行器 (Server)
              participant InnoDB as InnoDB 引擎
              participant Redo as Redo Log
              participant Bin as Binlog
              Exec->>InnoDB: 1. 修改 Buffer Pool 内存页
              InnoDB->>Redo: 2. 写 Redo Log（状态 = prepare）
              InnoDB-->>Exec: 告知已准备就绪
              Exec->>Bin: 3. 写 Binlog 并刷盘
              Exec->>InnoDB: 4. 调用提交接口
              InnoDB->>Redo: 5. 将 Redo Log 改为 commit 状态
          `,
          caption: '任何时刻发生断电，重启恢复时都以 Binlog 是否完整作为裁决依据',
        },
        {
          type: 'steps',
          title: '如果在两阶段提交中途断电，重启后怎么办？',
          steps: [
            { title: '在步骤 2 和 3 之间断电', md: 'Redo Log 处于 `prepare` 状态，且 Binlog 里**没有**对应记录 → 重启恢复时直接**回滚**该事务，主从一致。' },
            { title: '在步骤 3 和 5 之间断电', md: 'Redo Log 处于 `prepare` 状态，但检查发现 Binlog 里**已有完整记录** → 重启恢复时直接**提交**该事务，依然主从一致！' },
            { title: '如果不做两阶段提交会怎样？', md: '无论先写 Redo 还是先写 Binlog，只要中间崩溃，就会出现“主库有、从库无”或“从库有、主库无”的**数据不一致**。' },
          ],
        },
        {
          type: 'callout',
          style: 'key',
          md: '生产环境保证“双 1”最安全：`innodb_flush_log_at_trx_commit = 1`（每次提交 Redo 刷盘）且 `sync_binlog = 1`（每次提交 Binlog 刷盘）。',
        },
      ],
      takeaways: [
        'WAL（先写日志再异步刷脏页）把随机磁盘写转化为顺序写，是数据库兼顾性能与持久性的关键。',
        'Redo Log 归 InnoDB，负责崩溃恢复；Binlog 归 Server 层，负责主从复制与归档。',
        '两阶段提交把 Redo 拆成 `prepare` 和 `commit`，以 Binlog 是否完整作为崩溃恢复的唯一裁判。',
      ],
      quiz: [
        {
          q: '两阶段提交中，Redo Log 已写入 `prepare` 且 Binlog 也已完整刷盘，但在把 Redo Log 改为 `commit` 前突然断电，重启后 MySQL 会怎么处理这个事务？',
          options: ['直接回滚该事务', '提交该事务，使其生效', '数据库无法启动，必须人工修复', '删除 Binlog 里的对应记录'],
          answer: 1,
          explain: '重启恢复时发现 Redo 处于 prepare 且对应 Binlog 完整，说明从库可能已经拉走了这份 Binlog，因此主库会直接提交该事务以保证主从一致。',
        },
        {
          q: '关于 Redo Log 和 Binlog，下面哪项描述是正确的？',
          options: [
            'Redo Log 是 Server 层的，所有引擎都能用',
            'Binlog 采用固定大小循环覆盖写',
            'Redo Log 保证崩溃恢复，Binlog 用于主从复制与归档恢复',
            '有了 Binlog 后可以关闭 Redo Log 来提升性能',
          ],
          answer: 2,
          explain: 'Redo Log 属于 InnoDB 且循环写，负责崩溃恢复；Binlog 属于 Server 层且追加写，负责复制与归档，二者不可互相替代。',
        },
      ],
    },
  ],
};
