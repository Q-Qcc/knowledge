/**
 * MySQL 内核原理与运维实战 · 知识图谱源数据
 * 面向：进阶研发 / 架构师 / DBA（以 MySQL 8.0 + InnoDB 为主）
 * 涵盖：Server 层、InnoDB 存储与内存、索引与查询调优、事务与锁算法、日志与崩溃恢复、复制高可用与线上排障
 */
export default {
  meta: {
    id: 'mysql',
    title: 'MySQL 内核原理与运维全景',
    subtitle: '以 MySQL 8.0 / InnoDB 为主线，打通架构、存储页、索引、锁、日志、复制与线上排障',
    intro: `
      学 MySQL 最怕把 **数据页、Buffer Pool、B+ 树、MVCC、行锁间隙锁、Redo/Undo/Binlog、主从复制** 当成互不相关的八股去死背。
      事实上，它们围绕着两个终极矛盾咬合在一起：**内存与磁盘 5 个数量级的速度鸿沟**，以及 **高并发与数据一致性之间的博弈**。

      本图谱共梳理 **6 大模块 · 24 个核心知识点**，并用三条真实的生产链路把它们串成一张网：
      - **读路径**：一条带过滤和排序的 \`SELECT\` 如何穿越优化器、索引、Buffer Pool 与 MVCC；
      - **写路径**：一条 \`UPDATE\` 如何靠行锁、Undo、Redo/Binlog 两阶段提交与双写缓冲做到宕机不丢；
      - **运维与高可用**：主库提交的数据如何同步到从库，以及如何无锁改表与排查线上突发故障。
    `,
  },

  groups: [
    { id: 'server', name: 'Server 层与执行引擎', color: '#6366f1', desc: '连接管理、SQL 解析、成本优化器与统一引擎接口' },
    { id: 'storage', name: 'InnoDB 存储与内存', color: '#0ea5e9', desc: '表空间/数据页、行格式、Buffer Pool、Change Buffer 与双写刷脏' },
    { id: 'index', name: '索引内核与查询调优', color: '#8b5cf6', desc: 'B+ 树结构、联合索引、JOIN/排序执行内核与 EXPLAIN 诊断' },
    { id: 'tx', name: '事务、MVCC 与锁算法', color: '#10b981', desc: 'ACID 隔离级别、ReadView 版本链、行锁/间隙锁规则、MDL 与死锁' },
    { id: 'log', name: '日志系统与崩溃恢复', color: '#f59e0b', desc: 'Redo Log、Undo Log、Binlog 两阶段提交与断电重启恢复' },
    { id: 'ops', name: '复制、高可用与运维排障', color: '#ec4899', desc: '主从复制与延迟、MGR 高可用、Online DDL、参数调优与排障手册' },
  ],

  overview: [
    {
      type: 'callout',
      style: 'key',
      md: 'MySQL 采用经典的 **两层插件式架构**：上层 **Server 层** 负责连接、词法语法解析、基于成本的优化与复制归档；下层 **存储引擎层**（默认 InnoDB）负责数据页存储、内存缓冲、事务隔离与崩溃恢复。点击下方任意模块可直接跳转深入学习。',
    },
    {
      type: 'layers',
      title: 'MySQL 8.0 核心架构全景（点击模块深入）',
      arrow: '⇅',
      layers: [
        {
          name: '客户端与驱动层',
          note: 'JDBC / Go MySQL Driver / Proxy',
          items: [
            { label: '应用程序 & 连接池', node: 'connector', desc: 'HikariCP / Druid 长连接复用' },
            { label: '运维诊断与变更工具', node: 'ops-troubleshooting', desc: 'EXPLAIN / pt-query-digest / gh-ost' },
          ],
        },
        {
          name: 'Server 层',
          color: '#6366f1',
          note: '跨存储引擎公共逻辑（8.0 已移除 Query Cache）',
          items: [
            { label: '连接器 & 线程管理', node: 'connector', desc: '认证 / 权限快照 / 线程池' },
            { label: '解析器 & CBO 优化器', node: 'parser-optimizer', desc: 'AST / 统计信息 / 成本模型' },
            { label: '执行器 & Handler API', node: 'executor', desc: '表权限复核 / 驱动引擎' },
            { label: 'JOIN / 排序引擎', node: 'join-sort-engine', desc: 'NLJ / Hash Join / filesort' },
            { label: 'Binlog & 主从复制', node: 'binlog-2pc', desc: '归档日志 / GTID / 2PC' },
          ],
        },
        {
          name: 'InnoDB 内存结构',
          color: '#0ea5e9',
          note: '用内存吸收随机读写，顺序写日志兜底',
          items: [
            { label: 'Buffer Pool', node: 'buffer-pool', desc: '16KB 数据页缓存 / 冷热 LRU' },
            { label: 'Change Buffer', node: 'buffer-pool', desc: '非唯一二级索引写缓冲' },
            { label: 'Log Buffer', node: 'redo-log', desc: 'Redo Log 内存缓冲' },
            { label: 'Lock / MVCC 管理', node: 'innodb-locks', desc: '行锁 / 间隙锁 / ReadView' },
          ],
        },
        {
          name: 'InnoDB 磁盘持久化',
          color: '#f59e0b',
          note: '表空间管理 + 双写防半页 + WAL 崩溃恢复',
          items: [
            { label: '表空间与数据页 (.ibd)', node: 'tablespace-page', desc: '段 / 区 / 16KB 页 / B+ 树' },
            { label: 'Doublewrite 双写区', node: 'flush-doublewrite', desc: '防 16KB 页部分写失效' },
            { label: 'Redo Log (#innodb_redo)', node: 'redo-log', desc: '物理循环写 / WAL' },
            { label: 'Undo 表空间', node: 'undo-log', desc: '回滚 / MVCC 历史版本' },
          ],
        },
      ],
    },
    {
      type: 'mermaid',
      title: '读写与主从复制全链路总览',
      code: `
        flowchart LR
          Client["客户端 / 连接池"] --> Conn["连接器"] --> Opt["解析与优化器"] --> Exec["执行器"]
          Exec -->|"读：先查缓存页"| BP["Buffer Pool<br/>16KB 页"]
          BP -->|"未命中读盘"| IBD["B+ 树数据页<br/>.ibd 表空间"]
          BP -.->|"可见性判断"| MVCC["MVCC<br/>ReadView + Undo"]
          Exec -->|"写：先加锁"| Lock["行锁 / 间隙锁 / MDL"]
          Lock -->|"改内存脏页 + 写日志"| WAL["两阶段提交<br/>Redo Log + Binlog"]
          WAL -.->|"后台经双写刷脏"| DWB["Doublewrite<br/>→ .ibd 落盘"]
          WAL -->|"Dump 推送"| Rep["从库 IO/SQL 线程<br/>主从复制 / MGR"]
          click Conn href "#/node/connector"
          click Opt href "#/node/parser-optimizer"
          click Exec href "#/node/executor"
          click BP href "#/node/buffer-pool"
          click IBD href "#/node/tablespace-page"
          click MVCC href "#/node/mvcc"
          click Lock href "#/node/innodb-locks"
          click WAL href "#/node/binlog-2pc"
          click DWB href "#/node/flush-doublewrite"
          click Rep href "#/node/replication"
      `,
      caption: '点击图中任意模块直接跳转知识点；点击图表空白区域可放大查看',
    },
    {
      type: 'timeline',
      title: 'MySQL 核心版本演进（理解为什么很多旧经验已经过时）',
      items: [
        { time: 'MySQL 5.5', title: 'InnoDB 成为默认存储引擎', md: '取代不支持事务和行锁的 MyISAM，正式确立事务型数据库主力地位。' },
        { time: 'MySQL 5.6', title: 'Online DDL、ICP、GTID 与原生半同步', md: '引入索引下推（ICP）、GTID 复制、MRR 以及 In-Place Online DDL，大幅降低运维痛点。' },
        { time: 'MySQL 5.7', title: 'Dynamic 行格式默认、MGR 与并行复制', md: '默认行格式改为 `DYNAMIC`；推出基于 `LOGICAL_CLOCK` 的组提交并行复制、JSON 类型以及 InnoDB Group Replication（MGR）。' },
        { time: 'MySQL 8.0', title: '彻底移除 Query Cache，内核全面现代化', md: '移除查询缓存；数据字典迁入 InnoDB（告别 `.frm`）；新增 **INSTANT 秒级加列**、**Hash Join**、**EXPLAIN ANALYZE**、**直方图统计**、**动态 Redo 容量（8.0.30+）** 以及 `performance_schema.data_locks`。' },
      ],
    },
  ],

  storylines: [
    {
      title: '一条 SELECT 的奇幻漂流（读路径内核）',
      intro: '跟着一条带二级索引过滤、排序和分页的真实查询，看它如何穿过 Server 层优化器、联合索引、16KB 数据页与 MVCC 快照。',
      example: {
        lang: 'sql',
        file: 'select_orders.sql',
        code: `
          -- 表 orders(id PK, user_id, status, amount, created_at)
          -- 联合索引: KEY idx_user_status_time (user_id, status, created_at)
          SELECT id, status, amount
          FROM orders
          WHERE user_id = 10086
            AND status = 'PAID'
            AND created_at >= '2026-01-01'
          ORDER BY created_at DESC
          LIMIT 20;
        `,
      },
      overview: `
        sequenceDiagram
          participant App as 客户端连接池
          participant Conn as 连接器
          participant Planner as 解析与 CBO 优化器
          participant Exec as 执行器
          participant Engine as InnoDB (Buffer Pool / B+树 / MVCC)
          App->>Conn: 1. 复用长连接发送 SQL
          Conn->>Planner: 2. 生成 AST + 评估索引与排序成本
          Planner->>Exec: 3. 选定 idx_user_status_time 倒序扫描
          Exec->>Engine: 4. 校验表权限并调 Handler API 取行
          Engine->>Engine: 5. 查 Buffer Pool -> 定位 B+ 树页 -> 回表取 amount
          Engine->>Engine: 6. ReadView 判定行版本可见性
          Engine-->>Exec: 7. 返回满足条件的 20 行
          Exec-->>App: 8. 组装结果集返回客户端
      `,
      steps: [
        {
          title: '连接器：复用长连接，读取权限快照',
          node: 'connector',
          lines: [1, 2],
          md: `
            应用从连接池借出一条已认证的长连接，省去了 TCP 握手和身份校验。连接器维护着该会话的权限快照和连接级内存缓冲。
          `,
          blocks: [
            { type: 'callout', style: 'warn', md: 'MySQL 8.0 已经彻底删除查询缓存（Query Cache），SQL 不会去查什么“查询缓存”，而是直接进入解析器。' },
          ],
        },
        {
          title: '解析器与 CBO 优化器：算出最优执行计划',
          node: 'parser-optimizer',
          lines: [3, 4, 5, 6, 7, 8],
          md: `
            解析器构建抽象语法树（AST），预处理器确认 \`orders\` 表与各列存在。接着 **CBO 优化器** 读取 \`innodb_index_stats\` 统计信息，对比全表扫描和走 \`idx_user_status_time\` 的总成本（I/O + CPU）：
            - \`user_id = 10086\` 与 \`status = 'PAID'\` 精确命中联合索引前两列；
            - 第三列 \`created_at\` 既能做范围过滤，又能直接利用索引有序性做 **Backward index scan** 避免 \`filesort\`！
          `,
        },
        {
          title: '执行器：二次鉴权，按计划驱动引擎',
          node: 'executor',
          lines: [3, 4, 9],
          md: `
            执行器复核该连接对 \`orders\` 表是否有 \`SELECT\` 权限，打开表句柄，并按执行计划循环调用 InnoDB 的 \`ha_index_read_map\` / \`ha_index_prev\` 接口，收齐 20 条记录即停止扫描（\`LIMIT 20\` 短路）。
          `,
        },
        {
          title: 'Buffer Pool：16KB 数据页先看内存',
          node: 'buffer-pool',
          lines: [4, 5],
          md: `
            InnoDB 绝不会只从磁盘读 1 行，而是以 **16KB 页** 为单位去内存的 **Buffer Pool** 里查找目标页：
            - 命中则直接百纳秒级返回；
            - 未命中则从磁盘载入整页，并插入改进型 LRU 链表的 **Old 区头部（midpoint）**，避免偶发扫描冲掉热数据。
          `,
        },
        {
          title: '联合索引、ICP 与回表取 amount',
          node: 'composite-index',
          lines: [3, 5, 6, 7],
          md: `
            在二级索引 \`idx_user_status_time\` 上顺着 B+ 树定位到满足 \`(10086, 'PAID', >= '2026-01-01')\` 的叶子记录。

            因为 \`SELECT\` 还要查不在该索引里的 \`amount\` 列，InnoDB 必须拿着叶子节点里的主键 \`id\`，再去 **聚簇索引** 里查一次整行——这就是 **回表**。若开启索引下推（ICP），所有能靠索引列判定的条件会在回表前先过滤掉。
          `,
        },
        {
          title: '16KB 数据页内定位：Page Directory 二分',
          node: 'tablespace-page',
          lines: [5, 7],
          md: `
            拿到 16KB 数据页后，页里可能有几百条记录。InnoDB 不会从头遍历单向链表，而是先在页尾的 **Page Directory（页目录槽）** 里做二分查找，瞬间缩小到 4～8 条记录的分组，再顺着 \`next_record\` 指针精确定位目标行。
          `,
        },
        {
          title: 'MVCC 快照读：无锁判断行是否可见',
          node: 'mvcc',
          lines: [3, 5, 6],
          md: `
            即便此刻有另一个并发事务正在修改其中某条订单的 \`amount\` 尚未提交，这条普通 \`SELECT\` 既不会等锁，也不会读到脏数据。InnoDB 用当前事务的 **ReadView** 比对行记录隐藏列 \`DB_TRX_ID\`，不可见就顺着 \`DB_ROLL_PTR\` 去 [[undo-log|Undo Log 版本链]] 找到可见的历史快照返回。
          `,
        },
      ],
    },
    {
      title: '一条 UPDATE 如何做到宕机不丢？（写路径与恢复）',
      intro: '修改数据绝不是直接覆盖磁盘文件。跟着一条扣款更新语句，看 InnoDB 如何协调锁、Undo、Buffer Pool、Redo、Binlog 与双写缓冲。',
      example: {
        lang: 'sql',
        file: 'update_balance.sql',
        code: `
          BEGIN;
          UPDATE account
          SET balance = balance - 100
          WHERE id = 42;
          COMMIT;
        `,
      },
      overview: `
        sequenceDiagram
          participant Exec as Server 执行器
          participant InnoDB as InnoDB (锁/内存/Undo)
          participant Redo as Redo Log
          participant Bin as Binlog
          Exec->>InnoDB: 1. 获取表 MDL 读锁 + 行 X 锁
          InnoDB->>InnoDB: 2. 写 Undo Log + 修改 Buffer Pool 脏页
          InnoDB->>Redo: 3. 写 Redo Log (prepare 状态) 并刷盘
          Exec->>Bin: 4. 写 Binlog 并 fsync 落盘
          Exec->>Redo: 5. 写入 commit 标记，事务提交完成
          InnoDB-->>InnoDB: 6. 后台异步经 Doublewrite 刷脏页到 .ibd
      `,
      steps: [
        {
          title: '获取 MDL 锁与主键排他行锁（X 锁）',
          node: 'innodb-locks',
          lines: [1, 2, 4],
          md: `
            Server 层先给 \`account\` 表加 **MDL 共享写锁**（防此时有人执行 DDL 改表结构）；接着 InnoDB 走主键 B+ 树定位 \`id = 42\`，在 RR 级别下由于是唯一索引等值命中，临键锁退化为精准的 **Record Lock（排他记录锁）**，不锁间隙。
          `,
        },
        {
          title: '先记 Undo Log，再改 Buffer Pool 成为脏页',
          node: 'undo-log',
          lines: [3],
          md: `
            修改内存行之前，先把旧值 \`balance\` 与反向操作记入 **Undo Log**（既支撑 \`ROLLBACK\`，又把旧版本挂到行头的 \`DB_ROLL_PTR\` 供 [[mvcc|MVCC]] 读取）。

            然后更新 [[buffer-pool|Buffer Pool]] 中对应的 16KB 页，把该页挂入 **Flush List** 标为 **脏页（Dirty Page）**。
          `,
        },
        {
          title: 'WAL 顺序写：Redo Log 进入 prepare 状态',
          node: 'redo-log',
          lines: [3, 5],
          md: `
            为什么不马上把 16KB 脏页刷回 \`.ibd\`？因为不同行分散在磁盘各处，随机写 I/O 吞吐极低。
            InnoDB 采用 **WAL（Write-Ahead Logging）**，把页上的物理修改先顺序追加写入 **Redo Log**，在 \`COMMIT\` 第一步将其置为 \`prepare\` 状态并根据 \`innodb_flush_log_at_trx_commit\` 刷盘。
          `,
        },
        {
          title: '两阶段提交：写 Binlog 后再提交 Redo',
          node: 'binlog-2pc',
          lines: [5],
          md: `
            Server 层将逻辑变更写入 **Binlog**（带相同 \`XID\`）并按 \`sync_binlog = 1\` 落盘；随后通知 InnoDB 将 Redo Log 标记为 \`commit\`，客户端收到提交成功！
            这两步像“盖两枚关联印章”，彻底消除主库本地数据与 Binlog 归档/从库不一致的窗口。
          `,
        },
        {
          title: '后台异步刷脏与 Doublewrite 双写兜底',
          node: 'flush-doublewrite',
          lines: [3, 5],
          md: `
            事务早已返回成功，后台 Page Cleaner 线程会按 Checkpoint 节奏批量把脏页写回 \`.ibd\`。
            刷盘前会先顺序拷贝一份到 **Doublewrite Buffer**——万一 16KB 数据页刚写了一半（8KB）突然断电，重启时可以用双写区里的完整页副本修复，再重放 Redo Log。
          `,
        },
        {
          title: '万一此刻断电：重启后的崩溃恢复全流程',
          node: 'crash-recovery',
          lines: [5],
          md: `
            MySQL 重启后自动从最新的 Checkpoint LSN 出发：先用 Doublewrite 修好半写页 → 重放 Redo Log 前滚页数据 → 扫描处于 \`prepare\` 状态的事务，去 Binlog 查有没有完整对应的 \`XID\`（有则补提交，无则靠 Undo 回滚），毫秒至秒级恢复到断电前的一致状态。
          `,
        },
      ],
    },
    {
      title: '从主库写入到从库可读：复制、变更与排障',
      intro: '走出单机视角：看看生产环境里数据如何同步到从库、主库挂了怎么办、大表怎么加字段不锁库，以及突发告警怎么查。',
      example: {
        lang: 'sql',
        file: 'prod_ops.sql',
        code: `
          -- 1. 主库写入并生成 GTID 事务事件
          INSERT INTO orders(user_id, status, amount) VALUES (10086, 'PAID', 29900);
          -- 2. 从库异步/半同步回放，业务读从库
          SELECT * FROM orders WHERE user_id = 10086 ORDER BY id DESC LIMIT 1;
          -- 3. 线上亿级大表新增字段（8.0 INSTANT 秒级完成）
          ALTER TABLE orders ADD COLUMN coupon_id BIGINT DEFAULT NULL, ALGORITHM=INSTANT;
          -- 4. 突发锁等待 / 慢查询在线诊断
          SELECT * FROM performance_schema.data_lock_waits;
        `,
      },
      steps: [
        {
          title: '主库落盘 Binlog 并分配全局 GTID',
          node: 'binlog-2pc',
          lines: [1, 2],
          md: `
            主库事务完成两阶段提交后，ROW 格式的 Binlog 事件已持久化落盘，并附带全局唯一的 \`GTID\`（\`source_uuid:transaction_id\`）。主库的 Binlog Dump 线程立刻将其推送给已连接的从库。
          `,
        },
        {
          title: '从库 IO/SQL 线程与 WRITESET 并行回放',
          node: 'replication',
          lines: [3, 4],
          md: `
            从库 **IO 线程** 接收事件写入本地 **Relay Log**；若开启增强半同步（After-Sync），主库需等至少一个从库落盘 Relay Log 才向客户端返回成功。

            接着从库 **SQL 线程（多线程 Worker）** 按 \`WRITESET\` 依赖检测并发回放。如果大事务导致主从延迟，刚写完就立刻读从库可能查不到新订单，需要结合强制走主库或 GTID 位点等待策略。
          `,
        },
        {
          title: '高可用容灾与架构演进边界',
          node: 'ha-sharding',
          lines: [2, 4],
          md: `
            当主库彻底宕机时，高可用组件（Orchestrator / MHA 或基于 Paxos 的 **MGR**）会自动完成故障检测、选主、补齐差异日志与 VIP/路由切换。而当单机写吞吐或单表体积触及上限时，再审慎评估归档、读写分离或水平分库分表。
          `,
        },
        {
          title: '线上大表加字段：避开 MDL 锁表雪崩',
          node: 'online-ddl',
          lines: [5, 6],
          md: `
            线上最经典的 P0 事故之一就是直接执行 \`ALTER TABLE\`，被一个未提交的长事务挡住拿不到 **MDL 写锁**，结果把后面所有普通 \`SELECT\` 全堵在队列里拖垮连接池。
            MySQL 8.0 在表末尾加列支持 \`ALGORITHM=INSTANT\` 只改数据字典瞬间完成；对于必须重建表的变更，则需借助 \`INPLACE\`（配合 \`LOCK_WAIT_TIMEOUT\`）或 \`gh-ost\`。
          `,
        },
        {
          title: '线上突发告警：四板斧精准排障',
          node: 'ops-troubleshooting',
          lines: [7, 8],
          md: `
            面对 CPU 100%、IO 飙升、连接打满或死锁告警，切忌盲目重启！
            依次结合 \`SHOW PROCESSLIST\`、\`performance_schema.data_lock_waits\`、[[deadlock-troubleshoot|SHOW ENGINE INNODB STATUS]] 与 [[explain-slow-query|EXPLAIN ANALYZE]]，先止血（Kill 异常慢查/长事务），再根治索引、SQL 或刷脏参数。
          `,
        },
      ],
    },
  ],

  path: [
    {
      title: '阶段一：全局架构与 Server 执行层',
      desc: '先建立 MySQL 两层插件架构的全局认知，搞清 SQL 进门后到进入引擎前经历了什么',
      nodes: ['mysql-arch', 'connector', 'parser-optimizer', 'executor'],
    },
    {
      title: '阶段二：InnoDB 物理存储与内存缓冲',
      desc: '深入 16KB 数据页、行格式与 Buffer Pool，理解数据库如何弥合内存与磁盘的速度鸿沟',
      nodes: ['tablespace-page', 'row-format', 'buffer-pool', 'flush-doublewrite'],
    },
    {
      title: '阶段三：索引内核与 SQL 调优实战',
      desc: '从 B+ 树底层出发，彻底掌握联合索引、JOIN/排序内核与 EXPLAIN 诊断方法',
      nodes: ['bplus-tree', 'composite-index', 'join-sort-engine', 'explain-slow-query'],
    },
    {
      title: '阶段四：事务隔离、MVCC 与锁算法',
      desc: '攻克 MySQL 最硬核的并发控制：读懂 ReadView、逐条推演加锁规则并实战排查死锁',
      nodes: ['acid-isolation', 'mvcc', 'innodb-locks', 'deadlock-troubleshoot'],
    },
    {
      title: '阶段五：日志系统与崩溃恢复闭环',
      desc: '把 Redo、Undo、Binlog、两阶段提交和双写缓冲拼成完整的持久化与灾备拼图',
      nodes: ['redo-log', 'undo-log', 'binlog-2pc', 'crash-recovery'],
    },
    {
      title: '阶段六：复制、高可用与生产运维',
      desc: '迈向生产架构：掌握主从同步、高可用选型、大表无锁变更与核心排障手册',
      nodes: ['replication', 'ha-sharding', 'online-ddl', 'ops-troubleshooting'],
    },
  ],

  links: [
    { from: 'bplus-tree', to: 'innodb-locks', label: '行锁加在索引记录上' },
    { from: 'buffer-pool', to: 'redo-log', label: '脏页靠 WAL 兜底' },
    { from: 'flush-doublewrite', to: 'redo-log', label: '先修半写页再重放 Redo' },
    { from: 'undo-log', to: 'mvcc', label: '提供历史版本链' },
    { from: 'innodb-locks', to: 'online-ddl', label: 'MDL 阻塞是改表头号杀手' },
    { from: 'parser-optimizer', to: 'explain-slow-query', label: 'EXPLAIN 揭示 CBO 决策' },
  ],

  nodes: [
    /* ==================== GROUP 1: Server 层与执行引擎 ==================== */
    {
      id: 'mysql-arch',
      title: 'MySQL 逻辑架构与引擎插件',
      group: 'server',
      summary: 'MySQL 由 Server 层与可插拔存储引擎层组成，SQL 执行与数据存储彻底解耦。',
      hook: '为什么同一台 MySQL 实例里，A 表支持事务和行锁，B 表却不支持事务、一写就锁整张表？',
      difficulty: 1,
      minutes: 12,
      tags: ['架构', 'Server层', 'InnoDB', 'MySQL 8.0'],
      prereq: [],
      related: ['connector', 'tablespace-page', 'acid-isolation'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: 'MySQL 就像一家 **餐厅**：**Server 层** 是大堂经理和主厨（接待客人、看懂菜单、制定做菜顺序）；**存储引擎层** 是不同品类的冷库与货架（有的带温控和借还台账如 InnoDB，有的只是简单堆放如 MyISAM）。大堂经理只管按统一单据取食材，不关心货架内部怎么摆。',
        },
        {
          type: 'layers',
          title: 'Server 层 vs 存储引擎层职责切分',
          arrow: '↓',
          layers: [
            {
              name: 'Server 层（所有跨存储引擎功能）',
              color: '#6366f1',
              items: [
                { label: '连接器', node: 'connector', desc: '连接管理 / 认证 / 权限' },
                { label: '解析与优化器', node: 'parser-optimizer', desc: 'AST / 执行计划 / 内置函数' },
                { label: '执行器', node: 'executor', desc: '调用引擎 Handler API' },
                { label: 'Binlog', node: 'binlog-2pc', desc: '逻辑归档与主从复制' },
              ],
            },
            {
              name: '存储引擎层（按表指定，可插拔）',
              color: '#0ea5e9',
              items: [
                { label: 'InnoDB（默认主力）', node: 'tablespace-page', desc: '事务 / 行锁 / MVCC / 崩溃恢复' },
                { label: 'Memory', desc: '全内存哈希/B 树，重启数据丢失' },
                { label: 'MyISAM（历史遗留）', desc: '表锁 / 无事务 / 不安全恢复' },
              ],
            },
          ],
        },
        {
          type: 'compare',
          title: 'InnoDB vs MyISAM vs Memory 核心取舍',
          items: [
            {
              title: 'InnoDB',
              tag: '5.5+ 默认 / 生产必选',
              pros: ['完整 ACID 事务与崩溃安全恢复', '支持行级锁与 MVCC，高并发读写强', '支持外键、聚簇索引与 Online DDL'],
              cons: ['内存与磁盘空间开销略高于 MyISAM', '无缓存的总行数 `COUNT(*)` 需扫描索引'],
              verdict: '99% 线上业务唯一推荐的通用引擎',
            },
            {
              title: 'MyISAM',
              tag: '已淘汰',
              pros: ['表元数据直接记录总行数，`COUNT(*)` 无条件瞬时返回', '表文件紧凑'],
              cons: ['仅支持表级锁，并发写极差', '不支持事务，异常断电极易表损坏丢数据'],
              verdict: 'MySQL 8.0 连系统表都已全面迁入 InnoDB，切勿在新业务使用',
            },
            {
              title: 'Memory',
              tag: '临时计算',
              pros: ['全内存存储，默认 Hash 索引等值极快'],
              cons: ['表级锁；服务重启数据清空；不支持 TEXT/BLOB'],
              verdict: '仅适合极少数临时中间表（MySQL 8.0 默认内部临时表引擎也已改为 TempTable）',
            },
          ],
        },
        {
          type: 'callout',
          style: 'warn',
          md: 'MySQL 8.0 两项容易被旧资料误导的重大架构变化：① **彻底移除查询缓存（Query Cache）**——因为表上只要有任意一行更新就会清空整表缓存，高并发下反而成了全局锁瓶颈；② **移除 `.frm` 文件**，表结构元数据统一存入 InnoDB 事务性数据字典，实现真正的原子 DDL。',
        },
      ],
      takeaways: [
        'Server 层负责连接、SQL 解析优化、执行与 Binlog；存储引擎层负责数据的物理组织、缓存、锁与事务。',
        '存储引擎是 **表级别** 的（`ENGINE=InnoDB`），同一数据库内不同表可采用不同引擎，但生产一律用 InnoDB。',
        'MySQL 8.0 已彻底移除 Query Cache，并用事务性数据字典替代了 `.frm` 文件。',
      ],
      quiz: [
        {
          q: '在 MySQL 架构中，以下哪个组件属于 **Server 层** 而不是 InnoDB 存储引擎层？',
          options: ['Buffer Pool', 'Redo Log', 'Binlog 与查询优化器', 'Undo Log 与行级锁'],
          answer: 2,
          explain: 'Binlog、连接器、解析器、优化器、执行器都位于 Server 层，对所有引擎通用；Buffer Pool、Redo/Undo Log、行锁属于 InnoDB 特有能力。',
        },
        {
          q: 'MySQL 8.0 彻底移除查询缓存（Query Cache）的最核心原因是什么？',
          options: [
            '查询缓存无法缓存 `SELECT` 语句',
            '只要表发生任何写操作就会失效整表缓存，且全局锁竞争严重，写多或读写混合场景下弊大于利',
            '查询缓存只能在 MyISAM 下工作',
            'InnoDB 无法与内存交互',
          ],
          answer: 1,
          explain: 'Query Cache 粒度是整表，在高频更新的 OLTP 场景下命中率极低，反而带来严重的哈希锁争用和失效开销，因此 8.0 直接移除。',
        },
        {
          q: '一个 MySQL 8.0 实例中，可以通过 `ENGINE=...` 为不同的表指定不同的存储引擎。',
          answer: true,
          explain: 'MySQL 的存储引擎是表级插件架构，不同表可指定不同引擎（尽管线上几乎全部使用 InnoDB）。',
        },
      ],
    },

    {
      id: 'connector',
      title: '连接器、线程模型与连接池',
      group: 'server',
      summary: '负责建连认证、权限快照与会话内存管理，配合连接池与线程模型扛住高并发接入。',
      hook: '为什么刚执行 `REVOKE` 收回了某账号的权限，它已建立的连接还能继续查表？又为什么长连接跑久了 MySQL 内存会悄悄涨到 OOM？',
      difficulty: 2,
      minutes: 15,
      tags: ['连接器', '线程模型', '连接池', 'max_connections'],
      prereq: ['mysql-arch'],
      related: ['executor', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '连接器像 **写字楼前台**：入楼时核验身份证并查权限表，发你一张写满可进入楼层的 **门禁卡**；之后你在楼内刷卡畅行无阻，哪怕后台立刻注销了你的权限，只要你不出门重新领卡，旧门禁卡依然有效。',
        },
        {
          type: 'steps',
          title: '一次建连到断开的完整生命周期',
          steps: [
            { title: '1. TCP 握手与线程分配', md: '客户端连入 3306 端口完成 TCP 三次握手。社区版默认采用 **one-thread-per-connection**，优先从 `thread_cache_size` 缓存池复用空闲工作线程，没有再新建 OS 线程。' },
            { title: '2. 身份认证与主机匹配', md: '校验 `user@host` 与密码（MySQL 8.0 默认插件为 `caching_sha2_password`）。失败返回 `Access denied`，连续失败过多会触发 `max_connect_errors` 主机拉黑。' },
            { title: '3. 加载权限快照到会话', md: '一次性读取权限表并缓存在当前连接上下文中，后续同一连接里的语句鉴权都直接读这份快照。' },
            { title: '4. 空闲回收与内存释放', md: '空闲超过 `wait_timeout`（默认 28800 秒 = 8 小时）会被服务端主动断开。连接级临时内存（排序缓冲、网络包缓冲等）往往在连接断开或执行 `mysql_reset_connection` 时才彻底归还操作系统。' },
          ],
        },
        {
          type: 'compare',
          title: '长连接 + 连接池 vs 短连接',
          items: [
            {
              title: '长连接（配合连接池）',
              tag: '线上标配',
              pros: ['复用 TCP 与认证上下文，延迟低、吞吐高', '有效控制总并发连接数，避免端口耗尽'],
              cons: ['连接级内存长期驻留可能缓慢膨胀', '若池内最大存活时间大于 `wait_timeout` 会报 `Communications link failure`'],
              verdict: '设置 `maxLifetime` 略小于服务端 `wait_timeout`，并定期重建或调用 `mysql_reset_connection`',
            },
            {
              title: '短连接（每次 SQL 建连）',
              tag: '仅限低频脚本',
              pros: ['每次结束立刻释放连接内存', '不会残留长期 Sleep 连接'],
              cons: ['高并发下 TCP 握手 + TLS + 认证消耗巨大 CPU', '易产生大量 `TIME_WAIT` 导致客户端临时端口耗尽'],
              verdict: '高并发业务严禁使用短连接',
            },
          ],
        },
        {
          type: 'table',
          title: '连接层必盯核心参数与排障信号',
          headers: ['参数 / 状态', '建议与默认值', '核心作用与线上踩坑'],
          rows: [
            ['`max_connections`', '默认 151，生产常设 1000～3000', '超限直接报 `Too many connections`；MySQL 额外保留 1 个给 `SUPER`/`CONNECTION_ADMIN` 急救登录'],
            ['`thread_cache_size`', '默认自动计算（通常 32～100）', '缓存空闲线程。若 `Threads_created` 持续快速增长，说明短连接过多或缓存太小'],
            ['`wait_timeout`', '默认 28800s，生产常调至 600～1800s', '过大会堆积大量僵尸 `Sleep` 连接；调小时必须同步调小应用连接池的 `maxLifetime`'],
            ['`max_allowed_packet`', '8.0 默认 64MB', '单条 SQL 或批量 `INSERT` 超过此值直接断连报错'],
          ],
        },
        {
          type: 'details',
          summary: '深入：高并发下 one-thread-per-connection 为什么会性能骤降？',
          md: `
            当活跃并发线程远超 CPU 核数（例如 64 核机器同时跑 2000 个活跃线程）时，操作系统频繁进行 **线程上下文切换**，同时大量线程争抢 InnoDB 内部 Mutex / RW-Lock，吞吐量会出现明显的 **倒 U 型断崖下跌**。

            解决思路：① 应用侧连接池按业务合理限流（不是越大越好，一般单实例总活跃线程控制在 CPU 核数的 2～4 倍以内）；② 使用 MySQL 企业版 / Percona Server 的 **Thread Pool 插件**，用少量固定工作线程分组服务上万连接；③ 配合中间件（如 ProxySQL）做连接复用。
          `,
        },
      ],
      takeaways: [
        '连接器在建连瞬间拉取权限快照；权限变更只对 **新建连接** 生效，老连接需重连才生效。',
        '线上必用连接池管理长连接，并合理配置 `maxLifetime < wait_timeout` 以及定期重置连接防内存泄漏。',
        '社区版采用一连接一线程模型，活跃线程过多会触发剧烈上下文切换与锁争用，连接池大小并非越大越好。',
      ],
      quiz: [
        {
          q: 'DBA 给线上账号执行了 `REVOKE SELECT ON db.orders FROM app`，但 10 分钟后监控显示该账号依然在查询 `orders` 表，最可能的原因是？',
          options: [
            'REVOKE 语法需要重启 MySQL 才生效',
            '应用连接池复用了之前已建立的长连接，连接内缓存的仍是旧权限快照',
            'InnoDB 缓存了整张表的权限',
            'Binlog 尚未刷盘',
          ],
          answer: 1,
          explain: '权限是在连接建立时一次性读入连接上下文的，已有长连接不会感知权限回收，必须断开重连（或管理员 `KILL` 旧连接）才会生效。',
        },
        {
          q: '某微服务有 200 个 Pod，每个 Pod 配置连接池最大 50 条连接直连同一台 16 核 MySQL，业务高峰期最可能引发哪些问题？（多选）',
          options: [
            '总连接数上限达到 10000，打爆 `max_connections` 导致新请求被拒',
            '活跃并发线程过多导致严重上下文切换和锁争用，QPS 不升反降',
            '每个连接占用独立内存缓冲，加剧 MySQL OOM 风险',
            'B+ 树退化为链表',
          ],
          answer: [0, 1, 2],
          explain: '微服务扩缩容最容易放大连接池总数；过多连接不仅会打爆 `max_connections` 和内存，也会让 16 核 CPU 陷入线程调度地狱。B+ 树结构与此无关。',
        },
        {
          q: '把 `wait_timeout` 从 8 小时改小为 60 秒后，如果应用连接池里配置的空闲存活时间仍是 30 分钟，应用借出旧连接时可能遭遇服务端已关闭连接的报错。',
          answer: true,
          explain: '服务端 60 秒就主动断开了空闲连接，而连接池以为连接还活着，借给业务发 SQL 时就会报 broken pipe / EOF 错误。',
        },
      ],
    },

    {
      id: 'parser-optimizer',
      title: '解析器、CBO 优化器与统计信息',
      group: 'server',
      summary: '解析器构建语法树，基于成本的优化器（CBO）结合采样统计信息挑选代价最低的执行计划。',
      hook: '明明给 `status` 列建了索引，为什么昨天还走索引、今天表数据涨了一倍后，MySQL 突然改走全表扫描甚至选错了索引？',
      difficulty: 3,
      minutes: 20,
      tags: ['AST', 'CBO', '统计信息', 'optimizer_trace'],
      prereq: ['connector'],
      related: ['bplus-tree', 'executor', 'explain-slow-query'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '解析器是 **翻译官**（把中文 SQL 译成机器懂的语法树）；优化器是 **导航软件**——它不是死板地“有高速就上高速”，而是根据路况统计信息估算每条路线的综合耗时（I/O 成本 + CPU 成本），选总分最低的一条。但如果路况信息过时了，导航就会带你钻进死胡同。',
        },
        {
          type: 'mermaid',
          title: '一条 SQL 从文本到物理执行计划的编译流水线',
          code: `
            flowchart LR
              SQL["SQL 字符串"] --> Lex["词法分析<br/>切分 Token"]
              Lex --> Syn["语法分析<br/>构建 AST"]
              Syn --> Pre["预处理器<br/>校验表/列存在与权限语义"]
              Pre --> Rewrite["逻辑等价改写<br/>常量折叠 / 外连接转内连接"]
              Rewrite --> CBO["成本优化器 (CBO)<br/>读取统计信息计算 I/O + CPU Cost"]
              CBO --> Plan["最优物理执行计划"]
          `,
        },
        {
          type: 'table',
          title: 'InnoDB 统计信息是怎么算出来的？（为什么会不准）',
          headers: ['存储位置 / 概念', '计算机制', '容易踩的坑'],
          rows: [
            ['`mysql.innodb_table_stats`', '持久化记录表总行数估算（`n_rows`）、聚簇索引页数等', '总行数不是精确值，而是随机抽样 N 个页算平均值再乘总页数'],
            ['`mysql.innodb_index_stats`', '记录索引各前缀列的不重复值个数（**基数 Cardinality**）', '数据倾斜严重或批量导入/删除后，抽样页（默认 `innodb_stats_persistent_sample_pages=20`）可能严重失真'],
            ['自动更新阈值', '表改动行数超过总行数的 **10%** 时后台异步重新采样', '大表（如 5000 万行）需变动 500 万行才触发，期间统计信息可能早已过时'],
            ['直方图（MySQL 8.0）', '`ANALYZE TABLE t UPDATE HISTOGRAM ON col`', '针对 **无索引列** 或 **数据极度倾斜列** 提供精准分布估算，显著提升 CBO 准确度'],
          ],
        },
        {
          type: 'code',
          lang: 'sql',
          title: '怀疑优化器选错索引？用 optimizer_trace 看穿它的计算过程',
          code: `
            -- 1. 临时在当前会话开启优化器追踪（切忌全局开启）
            SET SESSION optimizer_trace = 'enabled=on';
            SELECT id, amount FROM orders WHERE user_id = 10086 AND status = 'PAID';
            -- 2. 查看优化器对每个候选索引算出的 rows 与 cost
            SELECT trace FROM information_schema.optimizer_trace;
            -- 3. 统计信息失真时，手动重新采样（极快，不锁数据写）
            ANALYZE TABLE orders;
            SET SESSION optimizer_trace = 'enabled=off';
          `,
          highlight: [2, 5, 7],
          notes: [
            { line: 2, text: '仅开启 `SESSION` 级别，避免给线上其他会话增加内存和 CPU 开销。' },
            { line: 5, text: 'JSON 里重点看 `rows_estimation` 和 `considered_execution_plans`，能直接看到为什么 A 索引输给了 B 索引或全表扫描。' },
            { line: 7, text: '当 `EXPLAIN` 预估的 `rows` 与实际偏差好几个数量级时，优先执行 `ANALYZE TABLE` 刷新采样统计。' },
          ],
        },
        {
          type: 'callout',
          style: 'tip',
          md: '优化器估算总成本 = **I/O 成本 + CPU 成本**（MySQL 8.0 在 `mysql.engine_cost` / `mysql.server_cost` 中可查默认权重，且区分页在内存还是磁盘的 I/O 代价）。当二级索引命中的行数较多时，大量 **回表随机 I/O** + 排序的估算成本就会超过全表顺序扫描，这是有索引却走 `ALL` 最常见的原因。',
        },
      ],
      takeaways: [
        'SQL 语法错报在语法分析阶段，表名/列名不存在报在预处理器阶段，此时都还没触碰存储引擎。',
        'MySQL 采用 **基于成本的优化器（CBO）**，选索引、选驱动表、选排序方式全部取决于成本估算。',
        '优化器“犯傻”通常源于 **采样统计信息失真**、**数据严重倾斜** 或 **忽略了回表与排序的真实代价**；排查首选 `EXPLAIN` + `optimizer_trace` + `ANALYZE TABLE`，慎用硬编码 `FORCE INDEX`。',
      ],
      quiz: [
        {
          q: 'InnoDB 中某个二级索引的基数（Cardinality）是如何得出的？',
          options: [
            '每次 `INSERT/DELETE` 时精确加减 1 维护',
            '随机抽取若干个叶子页（默认 20 页）统计不重复值，再推算整棵索引树的平均值',
            '执行 `SELECT COUNT(DISTINCT col)` 全扫得出',
            '由客户端驱动上报给服务端',
          ],
          answer: 1,
          explain: '精确维护基数成本太高，InnoDB 采用随机抽样估算（默认 20 页），因此大表倾斜数据时容易出现统计偏差。',
        },
        {
          q: '生产上发现某条 SQL 突然选错了索引，且 `EXPLAIN` 显示预估扫描行数 `rows` 比实际少 100 倍，最优先且低风险的处理手段是？',
          options: [
            '立刻重建整张表 `OPTIMIZE TABLE`',
            '先在业务代码里加上 `FORCE INDEX` 发布上线',
            '执行 `ANALYZE TABLE` 重新采样更新统计信息（必要时适度调大采样页数）',
            '重启 MySQL 实例',
          ],
          answer: 2,
          explain: '`ANALYZE TABLE` 仅做索引采样重写统计信息表，耗时极短且几乎无业务阻塞；`FORCE INDEX` 耦合硬编码，未来数据分布变化反而可能变慢；`OPTIMIZE TABLE` 会重建表代价极大。',
        },
        {
          q: '在 MySQL 8.0 中，对于没有建立索引但经常出现在 `WHERE` 条件里的数据倾斜列，可以创建 **直方图（Histogram）** 来帮助优化器更准确地估算过滤率。',
          answer: true,
          explain: 'MySQL 8.0 新增的直方图把列值分布分桶存进数据字典，不增加写放大（不同于建索引），能显著改善连接顺序和过滤行数估算。',
        },
      ],
    },

    {
      id: 'executor',
      title: '执行器与存储引擎接口',
      group: 'server',
      summary: '核对表级权限，按执行计划通过统一的 Handler API 循环驱动存储引擎读写数据。',
      hook: '慢查询日志里 `Rows_examined: 500000`，为什么我表里满足 `WHERE` 条件的明明只有 10 行？',
      difficulty: 2,
      minutes: 12,
      tags: ['执行器', 'Handler API', 'rows_examined'],
      prereq: ['parser-optimizer'],
      related: ['buffer-pool', 'composite-index'],
      blocks: [
        {
          type: 'md',
          md: '优化器产出的只是“作战蓝图”（执行计划），真正扣动扳机的是 **执行器**。Server 层定义了一套面向对象的抽象基类 `handler`（Handler API），每个存储引擎（InnoDB、MyISAM 等）只需实现这套虚函数接口，执行器就能像“拧水龙头”一样一行一行地从引擎拉取或写入数据。',
        },
        {
          type: 'steps',
          title: '执行器驱动 InnoDB 的标准四步',
          steps: [
            { title: '1. 权限复核与打开表', md: '结合 [[connector]] 缓存的权限快照，核对当前用户对目标表和列是否有 `SELECT / UPDATE / DELETE` 权限；从 `table_open_cache` 获取表对象句柄（同时向 Server 层申请 [[innodb-locks|MDL 锁]]）。' },
            { title: '2. 按计划调用首行定位接口', md: '若走全表扫描调用 `ha_rnd_init` + `ha_rnd_next`；若走索引调用 `ha_index_init` + `ha_index_read_map` 定位第一条满足索引前缀的记录。' },
            { title: '3. 逐行拉取与 Server 层残余过滤', md: '引擎每返回一行记录到执行器的 `record[0]` 缓冲，执行器就判断那些 **未能下推到引擎** 的 `WHERE` 条件：符合则送入结果集（或排序/聚合算子），不符合就丢弃并继续调 `ha_index_next`。' },
            { title: '4. 结束扫描并上报统计', md: '引擎返回 `HA_ERR_END_OF_FILE` 或达到 `LIMIT` 条数后关闭游标，统计本次语句的 `Rows_sent` 与 `Rows_examined`。' },
          ],
        },
        {
          type: 'mermaid',
          title: 'Server 层执行器与 InnoDB 引擎的交互边界',
          code: `
            sequenceDiagram
              participant Exec as Server 执行器
              participant Eng as InnoDB 引擎 (Handler)
              Exec->>Eng: ha_index_read_map(key = 10086)
              Eng-->>Exec: 返回第 1 行 (检查剩余 WHERE)
              Exec->>Eng: ha_index_next()
              Eng-->>Exec: 返回第 2 行 (检查剩余 WHERE)
              Note over Exec,Eng: 若开启 ICP 索引下推，引擎内部先过滤掉不满足索引列条件的行再返回
              Exec->>Eng: ha_index_next()
              Eng-->>Exec: HA_ERR_END_OF_FILE (扫描结束)
          `,
        },
        {
          type: 'callout',
          style: 'key',
          md: '**核心辨析：`Rows_examined` ≠ 引擎底层真实扫描行数！** `Rows_examined` 是 Server 层执行器累计收到的行数。如果某个条件通过 [[composite-index|索引下推（ICP）]] 在 InnoDB 内部就被滤掉了，或者某些扫描发生在引擎内部（如回滚段版本链遍历），两者会有差异——真正排查引擎负载时要结合 `Handler_read_*` 状态变量与 `EXPLAIN ANALYZE` 一起看。',
        },
      ],
      takeaways: [
        '执行器通过抽象的 **Handler API** 屏蔽不同存储引擎的物理实现差异。',
        '每次查询在打开表阶段会校验表级权限并加 MDL 锁，这是 DDL 与 DML 产生阻塞的源头之一。',
        '慢日志里的 `Rows_examined` 统计的是执行器向引擎“拉行”的计数；减少引擎到执行器的无效行传递（靠精准索引与 ICP）是提速关键。',
      ],
      quiz: [
        {
          q: '慢查询日志记录某条 `SELECT` 的 `Rows_sent: 5`、`Rows_examined: 800000`，这最说明什么问题？',
          options: [
            '网络带宽太小导致发送了 80 万次包',
            '索引过滤性太差或走了全表扫描，引擎向执行器吐了 80 万行才挑出 5 行有效结果',
            'InnoDB 发生了死锁重试',
            'Buffer Pool 空间不足',
          ],
          answer: 1,
          explain: '`Rows_sent` 是最终返回给客户端的行数，`Rows_examined` 是执行器从引擎读取并检查的行数，两者悬殊意味着存在大量无效扫描。',
        },
        {
          q: '以下关于执行器与存储引擎交互的描述，哪项是正确的？',
          options: [
            '执行器会一次性把整张表全拷贝到 Server 层内存再做过滤',
            '执行器通过 Handler API 按行迭代调用引擎接口，每取一行做一次残余条件判断',
            '表权限校验只在建连时执行，执行器不再做表级鉴权',
            'MySQL 8.0 中执行器直接解析 `.ibd` 文件格式',
          ],
          answer: 1,
          explain: '执行器采用 Volcano/迭代器风格按行调用 Handler API，既省内存又支持 `LIMIT` 提前终止；表级权限核对就在执行器（打开表）阶段完成。',
        },
      ],
    },

    /* ==================== GROUP 2: InnoDB 存储与内存 ==================== */
    {
      id: 'tablespace-page',
      title: '表空间层级与 16KB 数据页结构',
      group: 'storage',
      summary: 'InnoDB 按“表空间 → 段 → 区 → 16KB 页”管理磁盘空间，页内靠槽位目录实现二分查找。',
      hook: '为什么 InnoDB 每次磁盘读写都是 16KB 一整页？一个 16KB 的页里塞了几百条行记录，InnoDB 是如何瞬间定位到 `id = 42` 的？',
      difficulty: 3,
      minutes: 20,
      tags: ['表空间', '数据页', 'Page Directory', 'B+树物理基础'],
      prereq: ['mysql-arch'],
      related: ['row-format', 'bplus-tree', 'buffer-pool'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: 'InnoDB 的磁盘存储像一座 **图书馆**：**表空间（Tablespace）** 是整栋馆舍（`.ibd` 文件）；**段（Segment）** 是“索引目录区”和“正文书架区”；**区（Extent，1MB）** 是连续摆放的 64 个书架，确保顺序扫描时不东奔西跑；**页（Page，16KB）** 是单个书架，书架侧面贴着 **分组索引贴（Page Directory）**，让你不用从第一本书挨个翻。',
        },
        {
          type: 'layers',
          title: 'InnoDB 逻辑存储四级层级',
          arrow: '↓',
          layers: [
            {
              name: '表空间 (Tablespace)',
              color: '#0ea5e9',
              note: '默认 innodb_file_per_table = ON，每表独立 .ibd',
              items: ['独立表空间 (.ibd)', '系统表空间 (ibdata1)', 'Undo 表空间', '临时表空间'],
            },
            {
              name: '段 (Segment)',
              color: '#6366f1',
              note: '区分叶子节点与非叶子节点，方便顺序扫叶子',
              items: ['数据段 (Leaf Node Segment)', '索引段 (Non-Leaf Segment)', '回滚段 (Rollback Segment)'],
            },
            {
              name: '区 (Extent · 1MB)',
              color: '#8b5cf6',
              note: '连续的 64 个 16KB 页，消除大范围扫描的随机 I/O',
              items: ['连续 64 × 16KB 物理页（小表初期先按碎片页分配，满 32 页后整区分配）'],
            },
            {
              name: '页 (Page · 默认 16KB)',
              color: '#10b981',
              note: '磁盘与 Buffer Pool 交互的最小 I/O 单位',
              items: ['数据页 (INDEX Page)', 'Undo 页', 'Change Buffer 页', '系统页'],
            },
          ],
        },
        {
          type: 'html',
          title: 'InnoDB 16KB 数据页（INDEX Page）内部解剖图',
          html: `
            <svg viewBox="0 0 760 220" style="width:100%;max-width:760px;height:auto;display:block;margin:0 auto;font-family:system-ui,sans-serif">
              <defs>
                <style>
                  .pg-box { stroke: var(--line); stroke-width: 1.5; rx: 6; }
                  .pg-t { fill: var(--fg); font-size: 13px; font-weight: 700; text-anchor: middle; }
                  .pg-s { fill: var(--muted); font-size: 11px; text-anchor: middle; }
                  .pg-b { fill: var(--accent); font-size: 11px; font-weight: 600; text-anchor: middle; }
                </style>
              </defs>
              <rect x="10" y="16" width="102" height="118" class="pg-box" fill="rgba(99,102,241,0.14)"/>
              <text x="61" y="52" class="pg-t">File Header</text>
              <text x="61" y="72" class="pg-s">38 B</text>
              <text x="61" y="94" class="pg-s">页号 / 校验和</text>
              <text x="61" y="110" class="pg-s">上/下一页指针</text>

              <rect x="116" y="16" width="96" height="118" class="pg-box" fill="rgba(14,165,233,0.14)"/>
              <text x="164" y="52" class="pg-t">Page Header</text>
              <text x="164" y="72" class="pg-s">56 B</text>
              <text x="164" y="94" class="pg-s">槽数 / 行数</text>
              <text x="164" y="110" class="pg-s">页层级 / LSN</text>

              <rect x="216" y="16" width="84" height="118" class="pg-box" fill="rgba(139,92,246,0.14)"/>
              <text x="258" y="48" class="pg-t">Infimum</text>
              <text x="258" y="66" class="pg-t">Supremum</text>
              <text x="258" y="86" class="pg-s">26 B</text>
              <text x="258" y="106" class="pg-s">虚拟最小/大行</text>

              <rect x="304" y="16" width="154" height="118" class="pg-box" fill="rgba(16,185,129,0.16)"/>
              <text x="381" y="52" class="pg-t">User Records</text>
              <text x="381" y="72" class="pg-s">真实行记录单向链表</text>
              <text x="381" y="94" class="pg-b">按主键值有序串联 →</text>
              <text x="381" y="112" class="pg-s">从低地址向高地址生长</text>

              <rect x="462" y="16" width="84" height="118" class="pg-box" fill="rgba(148,163,184,0.12)" stroke-dasharray="4 3"/>
              <text x="504" y="62" class="pg-t">Free Space</text>
              <text x="504" y="84" class="pg-s">空闲空间</text>
              <text x="504" y="104" class="pg-s">双向挤占</text>

              <rect x="550" y="16" width="112" height="118" class="pg-box" fill="rgba(245,158,11,0.16)"/>
              <text x="606" y="52" class="pg-t">Page Directory</text>
              <text x="606" y="72" class="pg-s">每槽管 4～8 行</text>
              <text x="606" y="94" class="pg-b">← 槽位二分查找</text>
              <text x="606" y="112" class="pg-s">从高地址向低生长</text>

              <rect x="666" y="16" width="84" height="118" class="pg-box" fill="rgba(239,68,68,0.14)"/>
              <text x="708" y="52" class="pg-t">File Trailer</text>
              <text x="708" y="72" class="pg-s">8 B</text>
              <text x="708" y="94" class="pg-s">页尾校验和</text>
              <text x="708" y="110" class="pg-s">与页头比对</text>

              <path d="M 61 140 L 61 176 L 708 176 L 708 140" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3"/>
              <text x="385" y="196" class="pg-b">完整性校验：若 File Header 与 File Trailer 的校验和/LSN 不一致，说明发生了半页写入（需 Doublewrite 修复）</text>
            </svg>
          `,
          caption: '页间靠 File Header 的 `FIL_PAGE_PREV / NEXT` 构成双向链表，页内靠 `Page Directory` 二分 + `next_record` 单向链表查找',
        },
        {
          type: 'steps',
          title: '页内二分查找：如何在 200 行里秒找 id = 42？',
          steps: [
            { title: '1. 页内记录按主键串联成单向链表', md: '所有用户记录按主键值升序，通过记录头里的 `next_record` 偏移量连成单向链表（从 `Infimum` 出发指向 `Supremum`）。' },
            { title: '2. Page Directory 按 4～8 条记录分槽（Slot）', md: 'InnoDB 把单向链表切成若干小组：最小虚拟行 `Infimum` 独占第 0 槽，普通小组每组 4～8 行，最大记录的页内偏移量登记在 Page Directory 的槽数组里。' },
            { title: '3. 先对槽数组二分，再在小组内线性遍历', md: '找 `id = 42` 时，先在有序的槽数组上做 O(log K) 二分，瞬间定位到包含 42 的那个小组（最多 8 行），再顺着 `next_record` 最多走 8 步命中目标行！' },
          ],
        },
        {
          type: 'callout',
          style: 'tip',
          md: '为什么要坚持默认 `innodb_file_per_table = ON`（独立表空间）？当执行 `DROP TABLE` 或 `TRUNCATE TABLE` 时，独立 `.ibd` 文件会直接从文件系统删除并立刻归还磁盘空间；如果全部塞在共享系统表空间 `ibdata1` 里，删表后磁盘空间几乎无法自动收缩。',
        },
      ],
      takeaways: [
        'InnoDB 以 **16KB 数据页** 作为内存与磁盘交互的最小单位；通过 **区（Extent，1MB）** 保证相邻页的物理连续性，加速范围扫描。',
        '数据页之间通过 `File Header` 中的前后指针连成双向链表；数据页内部通过 **Page Directory 二分 + 单向链表** 实现 O(log N) 页内查找。',
        '`File Header` 与 `File Trailer` 首尾各存一份校验和与 LSN，专门用于检测磁盘断电引发的 **部分写失效**。',
      ],
      quiz: [
        {
          q: 'InnoDB 数据页（16KB）中，为了加快在几百条行记录中定位某一条主键的速度，使用了什么机制？',
          options: [
            '在页内构建一棵红黑树',
            '从第一条记录顺序遍历到底',
            '用 Page Directory 将有序行链表按 4～8 行分槽，先对槽数组二分查找再小范围遍历',
            '把每一行单独存成一个小文件',
          ],
          answer: 2,
          explain: '页内记录本身是按主键有序的单向链表，不能直接随机访问；Page Directory 记录每个分组最大行的偏移量，从而支持 O(log K) 二分定位到小分组。',
        },
        {
          q: '为什么 InnoDB 要在“页（16KB）”之上再引入“区（Extent，连续 64 页 = 1MB）”的概念？',
          options: [
            '为了限制每张表最大只能存 1MB',
            '避免相邻的叶子页物理上分散在磁盘各处，使范围查询时能尽量做顺序磁盘 I/O',
            '为了兼容 MyISAM 格式',
            '为了让每行可以超过 1MB',
          ],
          answer: 1,
          explain: '如果只按单个 16KB 页零散分配，B+ 树相邻叶子页在磁盘上可能相隔甚远，范围扫描会退化为随机 I/O；按 1MB 连续区分配能保持物理局部性。',
        },
        {
          q: '开启 `innodb_file_per_table = ON` 后，执行 `DELETE FROM big_table`（不带 WHERE 删光数据）会立刻让对应的 `.ibd` 文件体积变小。',
          answer: false,
          explain: '`DELETE` 只是把记录打上 `delete_mask` 标记并将页/空间标为可复用，**不会**缩小 `.ibd` 物理文件体积！只有 `TRUNCATE`、`DROP` 或重建表（如 `ALTER TABLE ... ENGINE=InnoDB`）才会释放磁盘空间给操作系统。',
        },
      ],
    },

    {
      id: 'row-format',
      title: '行格式、记录头与行溢出',
      group: 'storage',
      summary: '一条行记录由变长列表、NULL 标志位、记录头、隐藏列和真实列构成，超大字段会触发行溢出。',
      hook: '为什么 `VARCHAR(65535)` 在 `utf8mb4` 字符集下根本建不出来？为什么大 `TEXT` 字段放进主表会拖垮 `SELECT *` 性能？',
      difficulty: 3,
      minutes: 18,
      tags: ['Dynamic', '行溢出', '隐藏列', '记录头'],
      prereq: ['tablespace-page'],
      related: ['bplus-tree', 'mvcc', 'undo-log'],
      blocks: [
        {
          type: 'html',
          title: 'InnoDB 行记录（Compact / Dynamic）二进制布局',
          html: `
            <svg viewBox="0 0 760 170" style="width:100%;max-width:760px;height:auto;display:block;margin:0 auto;font-family:system-ui,sans-serif">
              <defs>
                <style>
                  .r-box { stroke: var(--line); stroke-width: 1.5; rx: 5; }
                  .r-t { fill: var(--fg); font-size: 12px; font-weight: 700; text-anchor: middle; }
                  .r-s { fill: var(--muted); font-size: 10.5px; text-anchor: middle; }
                </style>
              </defs>
              <rect x="8" y="20" width="122" height="92" class="r-box" fill="rgba(245,158,11,0.15)"/>
              <text x="69" y="54" class="r-t">变长字段长度列表</text>
              <text x="69" y="74" class="r-s">逆序存放非 NULL</text>
              <text x="69" y="90" class="r-s">VARCHAR 等长度</text>

              <rect x="134" y="20" width="96" height="92" class="r-box" fill="rgba(236,72,153,0.15)"/>
              <text x="182" y="54" class="r-t">NULL 值列表</text>
              <text x="182" y="74" class="r-s">每个可空列 1 bit</text>
              <text x="182" y="90" class="r-s">全 NOT NULL 则省</text>

              <rect x="234" y="20" width="128" height="92" class="r-box" fill="rgba(99,102,241,0.16)"/>
              <text x="298" y="48" class="r-t">记录头 (5 Bytes)</text>
              <text x="298" y="68" class="r-s">delete_mask / heap_no</text>
              <text x="298" y="84" class="r-s">record_type / n_owned</text>
              <text x="298" y="100" class="r-s">next_record (链表指针)</text>

              <rect x="366" y="20" width="184" height="92" class="r-box" fill="rgba(16,185,129,0.16)"/>
              <text x="458" y="48" class="r-t">InnoDB 隐藏列</text>
              <text x="458" y="68" class="r-s">row_id (6B, 无主键/唯一非空键时生成)</text>
              <text x="458" y="84" class="r-s">trx_id (6B, 最近修改事务 ID)</text>
              <text x="458" y="100" class="r-s">roll_pointer (7B, 指向 Undo 版本)</text>

              <rect x="554" y="20" width="198" height="92" class="r-box" fill="rgba(14,165,233,0.16)"/>
              <text x="653" y="54" class="r-t">真实业务列数据</text>
              <text x="653" y="74" class="r-s">col1 | col2 | col3 ...</text>
              <text x="653" y="92" class="r-s">超长列在 Dynamic 中仅存 20B 溢出页指针</text>

              <text x="380" y="142" class="r-s">← 元数据头区（紧挨着数据区前面，利用 CPU 缓存局部性）   |   真实行内容区（next_record 指针正好指向两区交界处）→</text>
            </svg>
          `,
          caption: 'MySQL 5.7+ 与 8.0 默认行格式均为 `DYNAMIC`；隐藏列 `trx_id` 和 `roll_pointer` 是 MVCC 与回滚的物理底座',
        },
        {
          type: 'compare',
          title: 'Compact vs Dynamic 行格式处理行溢出的区别',
          items: [
            {
              title: 'COMPACT（旧默认）',
              tag: 'MySQL 5.6 之前',
              md: '当 `VARCHAR` / `TEXT` / `BLOB` 单列过大触发行溢出时：',
              pros: ['前 768 字节留在当前数据页，前缀查询少一次 I/O'],
              cons: ['大字段占用了宝贵的 16KB 聚簇页空间，导致每页能存的行数大幅减少、B+ 树变高'],
              verdict: '已不推荐，升级或建表默认用 Dynamic',
            },
            {
              title: 'DYNAMIC（8.0 默认）',
              tag: '推荐 / 默认',
              md: '同样是紧凑布局，但对溢出列更彻底：',
              pros: ['触发行溢出时，整列完全挪到独立的 **溢出页（Off-Page）**，原页只留 **20 字节指针**', '让聚簇索引数据页尽可能多塞行，降低 B+ 树高度'],
              cons: ['每次读取该大字段都必须额外访问一次溢出页 I/O'],
              verdict: '业务层不要把高频查的核心列和大 TEXT/BLOB 混在一张表里，更不要 `SELECT *`',
            },
          ],
        },
        {
          type: 'cards',
          title: '隐藏列与记录头里的关键伏笔',
          cols: 3,
          items: [
            { icon: '🔑', title: 'DB_ROW_ID (6B)', md: '表没有显式主键且没有 `NOT NULL UNIQUE` 索引时，InnoDB 偷偷生成全局共享递增的 6 字节 `row_id` 作为聚簇键——高并发插入时会争抢全局 `dict_sys.row_id` 锁！' },
            { icon: '🕰️', title: 'DB_TRX_ID & ROLL_PTR', md: '6 字节事务 ID + 7 字节回滚指针，每行强制存在，直接支撑 [[mvcc|MVCC 可见性判断]] 与 [[undo-log|Undo 版本链]]。' },
            { icon: '🗑️', title: 'delete_mask (1 bit)', md: '`DELETE` 不会立刻物理擦除行，而是先将 `delete_mask` 置 1，等待后台 [[undo-log|Purge 线程]] 确认没有 ReadView 需要它后再回收空间。' },
          ],
        },
        {
          type: 'callout',
          style: 'warn',
          md: 'MySQL 规定单行所有非 TEXT/BLOB 列的总长度不能超过 **65,535 字节**（包含变长长度字节和 NULL 标志位）。在 `utf8mb4` 下每个字符最多占 4 字节，因此单列 `VARCHAR` 上限约 `(65535 - 3) / 4 ≈ 16383` 个字符；而且 InnoDB 要求一个 16KB 数据页 **至少放下 2 条完整行记录**（否则 B+ 树退化为链表），单行超过约 8000 字节就会触发行溢出。',
        },
      ],
      takeaways: [
        'InnoDB 8.0 默认采用 `DYNAMIC` 行格式；发生行溢出时把整列迁至溢出页，原页只留 20 字节指针。',
        '每条记录强制携带 `trx_id`（6B）与 `roll_pointer`（7B）；如果没有主键和唯一非空键还会生成 `row_id`（6B），线上建表务必显式定义主键。',
        '把频繁不用的大 `TEXT`/`JSON`/`BLOB` 字段拆到扩展表，并声明尽可能多的 `NOT NULL`，能提升单页行密度、节省 NULL 位图开销。',
      ],
      quiz: [
        {
          q: '在 InnoDB 默认的 `DYNAMIC` 行格式下，当一个 `TEXT` 字段发生行溢出时，原始数据页里会保留什么？',
          options: [
            '保留前 768 字节数据 + 20 字节溢出页指针',
            '只保留 20 字节的溢出页指针，实际列数据全部存入溢出页',
            '保留全部数据并自动把数据页扩大到 64KB',
            '报错拒绝插入',
          ],
          answer: 1,
          explain: '保留前 768 字节是旧版 `COMPACT` / `REDUNDANT` 的行为；`DYNAMIC`（及 `COMPRESSED`）只在原页存 20 字节指针，把全部列内容放到溢出页，从而腾出主数据页空间。',
        },
        {
          q: '为什么线上规范强烈要求每张 InnoDB 表都显式定义主键（如 `BIGINT UNSIGNED`）？以下原因正确的有？（多选）',
          options: [
            '若无主键且无非空唯一索引，InnoDB 隐式生成的 6 字节 `row_id` 依赖全局自增锁，高并发写入会成为热点瓶颈',
            '隐式 `row_id` 无法被业务 SQL 直接用于精准定位或分批清理',
            '若表中存在很长的非空唯一索引（如 `VARCHAR(64)`），会被误选为聚簇索引，导致所有二级索引体积暴涨',
            '没有主键的表无法使用 `SELECT` 语句',
          ],
          answer: [0, 1, 2],
          explain: 'InnoDB 选聚簇索引顺序：显式主键 → 第一个非空唯一索引 → 隐式全局 `row_id`。前三项都是真实生产隐患；无主键表仍可 `SELECT`。',
        },
      ],
    },

    {
      id: 'buffer-pool',
      title: 'Buffer Pool、冷热 LRU 与 Change Buffer',
      group: 'storage',
      summary: 'InnoDB 的核心内存引擎：用改进型冷热 LRU 缓存数据页，用 Change Buffer 合并二级索引随机写。',
      hook: '平时接口稳定 3ms，为什么半夜跑了一次离线全表导出，第二天早上核心业务查询延迟集体飙升 5 倍？',
      difficulty: 3,
      minutes: 22,
      tags: ['Buffer Pool', '冷热LRU', 'Change Buffer', '内存调优'],
      prereq: ['tablespace-page', 'executor'],
      related: ['flush-doublewrite', 'redo-log', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: 'Buffer Pool 是你的 **办公桌**：高频工具书摊在桌上随手翻（纳秒级），冷门书放仓库（磁盘）。**传统 LRU** 的致命弱点在于：如果有人抱来一箱只扫一眼的旧报纸（全表扫描 / 预读）全塞到桌头，会把你的常用工具书全挤回仓库！InnoDB 的 **冷热分区 LRU** 相当于在桌角划了块“临时收件区”，新书必须在这里放满 1 秒且再次被翻阅，才有资格升到核心桌面。',
        },
        {
          type: 'mermaid',
          title: 'InnoDB 改进型冷热 LRU 链表（防缓存污染核心设计）',
          code: `
            flowchart LR
              subgraph Young["热数据区 Young (默认占 63%)"]
                Y1["Young 头部<br/>最热数据页"] --- Y2["Young 前 1/4 区<br/>命中不移动减少锁开销"] --- Y3["Young 尾部"]
              end
              subgraph Old["冷数据区 Old (默认占 37%)"]
                O1["midpoint<br/>新页统一入口"] --- O2["Old 中部"] --- O3["Old 尾部<br/>内存满时优先淘汰"]
              end
              Disk["磁盘读入的新页<br/>(查询 / 预读)"] -->|"① 先插入 midpoint"| O1
              O1 -->|"② 停留 > 1s 且再次访问<br/>才晋升到 Young 头部"| Y1
              Y3 --- O1
          `,
          caption: '两大防线：`innodb_old_blocks_pct = 37`（冷区占比）+ `innodb_old_blocks_time = 1000ms`（晋升冷却窗口）',
        },
        {
          type: 'cards',
          title: 'Buffer Pool 内部的三大控制链表',
          cols: 3,
          items: [
            { icon: '🆓', title: 'Free List（空闲链表）', md: '串联所有尚未装载数据的空闲缓冲页。每次从磁盘读页，优先从这里摘一个空闲槽位，摘完才去 LRU 尾部淘汰。' },
            { icon: '🔥', title: 'LRU List（淘汰链表）', md: '管理所有已加载的数据页，通过 **Young / Old 分区** 抵御全表扫描和线性预读（`innodb_read_ahead_threshold`）造成的缓存污染。' },
            { icon: '✏️', title: 'Flush List（脏页链表）', md: '按 **首次被修改的 LSN（oldest_modification）** 排序串联所有脏页，供后台 Page Cleaner 线程推进 [[flush-doublewrite|Checkpoint 刷盘]]。' },
          ],
        },
        {
          type: 'section',
          title: '写放大克星：Change Buffer（写缓冲）',
          md: '更新一条数据时，如果要改的 **非唯一普通二级索引页** 恰好不在 Buffer Pool 里，难道要先花一次随机磁盘读把旧页载入内存再改吗？不用！InnoDB 会把这次索引变更先记在内存的 **Change Buffer**（同时也写入 [[redo-log|Redo Log]] 保证宕机不丢），直接返回成功！等未来有查询真正把该索引页读入 Buffer Pool，或后台 Master 线程空闲时，再一次性把多条变更 **Merge** 进索引页——把多次随机 I/O 合并成一次！',
        },
        {
          type: 'compare',
          title: '普通二级索引 vs 唯一索引：为什么唯一索引不能用 Change Buffer？',
          items: [
            {
              title: '普通二级索引',
              tag: '支持 Change Buffer',
              pros: ['更新不在内存的索引页时直接写 Change Buffer，省去一次随机磁盘读', '写多读少场景（如日志/流水表）写入吞吐可提升数倍'],
              cons: ['如果业务写完立刻读，会立刻触发 Merge，反而多了一点内存维护开销'],
              verdict: '若业务层已保证唯一性，尽量建普通索引而非唯一索引',
            },
            {
              title: '唯一索引 (UNIQUE)',
              tag: '无法使用 Change Buffer',
              pros: ['数据库层强制兜底唯一性约束'],
              cons: ['每次插入/更新前必须先判断键值是否冲突，**被迫立刻把对应数据页读入内存**，Change Buffer 完全派不上用场'],
              verdict: '仅在必须由数据库强保证唯一约束的字段上使用',
            },
          ],
        },
        {
          type: 'details',
          summary: '运维必查：Buffer Pool 命中率公式与多实例参数',
          md: `
            - **容量规划**：专用数据库服务器上将 \`innodb_buffer_pool_size\` 设为物理内存的 **60% ～ 75%**（8.0 支持动态在线调整）。
            - **多实例降锁冲突**：当 Buffer Pool 大于 1GB 时，设置 \`innodb_buffer_pool_instances = 8\`（或 16），把大池拆成多个独立子池，各管各的 LRU/Flush 锁，大幅缓解高并发内存锁争用。
            - **命中率检查**（通过 \`SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool_read%'\`）：
              \`命中率 = 1 - (Innodb_buffer_pool_reads / Innodb_buffer_pool_read_requests)\`
              健康生产库应稳定在 **99% 以上**；如果跌破 95%，通常说明内存不够或出现大量全表扫盘。
            - **重启预热**：8.0 默认开启 \`innodb_buffer_pool_dump_at_shutdown = ON\` 与 \`innodb_buffer_pool_load_at_startup = ON\`，关机时导出热页 ID 列表，重启后后台自动恢复热缓存，避免冷启动雪崩。
          `,
        },
      ],
      takeaways: [
        'Buffer Pool 以 **16KB 页** 缓存数据与索引，内部由 **Free / LRU / Flush** 三条核心链表调度。',
        '改进型 LRU 通过 **37% Old 区 + 1 秒晋升门槛** 防止全表扫描冲掉核心热数据；Young 区前 1/4 命中不移动以减少链表锁开销。',
        '**Change Buffer** 只适用于 **非唯一二级索引**（唯一索引必须立刻读盘判重），适合写多读少场景；在纯 NVMe SSD 上若写完即读较多可评估调低或关闭。',
      ],
      quiz: [
        {
          q: '为什么全表扫描一条几十万行的大表，默认情况下不会把 InnoDB Buffer Pool 里的核心热数据全部挤出去？',
          options: [
            '全表扫描根本不经过 Buffer Pool',
            '新载入的页先进入 Old 区头部，且必须在 Old 区停留超过 `innodb_old_blocks_time`（默认 1 秒）后再次被访问才会晋升到 Young 区；全表扫描对同一页的多次行读取通常在几毫秒内完成，不会晋升',
            'Buffer Pool 会自动拒绝全表扫描的页',
            '全表扫描只走 Change Buffer',
          ],
          answer: 1,
          explain: '顺序全表扫描虽然会在几毫秒内连续读同一页里的上百行，但时间间隔远小于 1000ms，因此这些页始终被挡在 Old 区并很快淘汰，保护了占 63% 空间的 Young 热区。',
        },
        {
          q: '以下哪种操作可以享受 InnoDB **Change Buffer** 的写优化加速？',
          options: [
            '往主键聚簇索引插入一条新记录',
            '往带有 `UNIQUE` 约束的手机号索引插入一条记录',
            '更新一个不在 Buffer Pool 中的普通二级索引列',
            '执行 `SELECT` 全表扫描',
          ],
          answer: 2,
          explain: '主键索引与唯一索引都必须先校验唯一性，被迫把目标页读入内存；只有 **非唯一普通二级索引** 才能暂存到 Change Buffer 延迟合并。',
        },
        {
          q: '某专有 MySQL 服务器有 64GB 物理内存，把 `innodb_buffer_pool_size` 设为 62GB 是最理想的配置。',
          answer: false,
          explain: '绝对不行！OS 内核、连接线程内存、排序/JOIN 缓冲、Redo/Binlog 缓存等都需要预留内存；把 Buffer Pool 设满 62GB 极易在高并发时触发 Linux OOM Killer 直接杀掉 `mysqld`。建议控制在 60%～75%（约 40～48GB）。',
        },
      ],
    },

    {
      id: 'flush-doublewrite',
      title: '脏页刷盘、Checkpoint 与双写缓冲',
      group: 'storage',
      summary: '后台线程按 Checkpoint 节奏把脏页经 Doublewrite 双写区安全落盘，避免刷脏抖动与半写页损坏。',
      hook: '为什么平时 1ms 的简单 SQL，偶尔会毫无征兆地卡顿几百毫秒甚至几秒？又为什么断电后有了 Redo Log 竟然还救不了“写了一半的数据页”？',
      difficulty: 3,
      minutes: 18,
      tags: ['脏页', 'Checkpoint', 'Doublewrite', '刷脏抖动'],
      prereq: ['buffer-pool'],
      related: ['redo-log', 'crash-recovery', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '脏页刷盘就像 **餐厅收银台往账本誊抄**：平时忙的时候先记在草稿纸（Buffer Pool + Redo Log）上，闲了再慢慢抄进总账（`.ibd`）。但如果一直不抄，草稿纸写满了（Redo 满）或桌面堆不下新客单（Buffer Pool 满），就只能 **叫停接单、全员突击抄账**——这就是线上“MySQL 突然抖一下”的真相！',
        },
        {
          type: 'cards',
          title: '触发脏页刷盘（Flush）的 4 种时机',
          cols: 2,
          items: [
            { icon: '🚨', title: '1. Redo Log 写满了（最危险！）', md: 'Redo Log 的 `write pos` 追上了 `checkpoint`，此时 **所有更新操作全部暂停**，强制推进刷脏直到腾出空间——这是最剧烈的线上抖动！' },
            { icon: '⚠️', title: '2. Buffer Pool 内存不够用', md: '需要淘汰 LRU 尾部的页腾位置，如果淘汰的正好是脏页，必须先同步刷盘才能复用；若单次淘汰太多脏页也会拖慢查询。' },
            { icon: '🌙', title: '3. 后台 Page Cleaner 定期平滑刷脏', md: '系统正常运转时，后台线程根据 **脏页比例** 与 **Redo 生成速率** 动态计算刷盘速度，把脏页细水长流地落盘。' },
            { icon: '🔌', title: '4. MySQL 正常关闭', md: '优雅停机时将内存里所有脏页全部刷回磁盘，下次启动无需做崩溃恢复。' },
          ],
        },
        {
          type: 'section',
          title: '核心难题：为什么有了 Redo Log 还需要 Doublewrite Buffer？',
          md: 'InnoDB 一个数据页是 **16KB**，而操作系统文件系统页 / 磁盘扇区通常是 **4KB**。如果刷脏页时刚写完前 8KB 突然断电，磁盘上这个页就会变成“一半新、一半旧”的 **断裂页（Partial Page Write）**！\n\n为什么 Redo Log 救不了断裂页？因为 InnoDB 的 Redo Log 记录的是 **基于完整旧页的物理偏移增量**（例如“把第 5 页偏移 100 处改 4 字节”）。如果磁盘上的基页本身已经损坏残缺，重放增量日志也拼不出正确的页！',
        },
        {
          type: 'mermaid',
          title: 'Doublewrite Buffer（双写缓冲）如何做到零半页损坏',
          code: `
            flowchart LR
              BP["Buffer Pool 脏页<br/>(16KB)"] -->|"① 内存拷贝到双写缓冲"| DWBMem["Doublewrite 内存区<br/>(顺序聚合)"]
              DWBMem -->|"② 顺序写磁盘 + fsync<br/>(速度极快)"| DWBDisk["Doublewrite 磁盘区<br/>(8.0.20+ 独立 #ib_*.dblwr)"]
              DWBDisk -->|"③ 再离散写回各自表空间"| IBD["各表 .ibd 数据文件<br/>(随机写)"]
              DWBDisk -.->|"若步骤 3 断电致半页损坏<br/>重启直接用此完整副本覆盖修复"| IBD
          `,
          caption: 'MySQL 8.0.20 起 Doublewrite 从系统表空间拆出为独立 `.dblwr` 文件，并发刷盘性能进一步提升',
        },
        {
          type: 'table',
          title: '驯服刷脏抖动的关键运维参数',
          headers: ['参数', '默认与建议', '调优原理'],
          rows: [
            ['`innodb_io_capacity`', '默认 200（严重偏低！）<br/>SSD 建议设为实测随机 IOPS 的 50%～75%（如 2000～10000）', '告诉 InnoDB 你的磁盘有多快；如果 SSD 还留着默认 200，InnoDB 会以为是老机械盘、刷脏太慢，最终憋出 Redo 满的大抖动'],
            ['`innodb_io_capacity_max`', '默认 2000，建议设为 `io_capacity` 的 2 倍', '紧急追赶刷脏时的最大 IOPS 上限'],
            ['`innodb_max_dirty_pages_pct`', '8.0 默认 90%，`lwm` 默认 10%', '脏页占比超过 `lwm` 即开始平滑预刷；监控 `Innodb_buffer_pool_pages_dirty / total` 尽量不超过 75%'],
            ['`innodb_flush_neighbors`', '8.0 已默认改为 **0（关闭）**', '刷一个脏页时是否“连坐”把同区相邻脏页一起刷；机械盘省寻道，**SSD 必须设为 0** 以免减少 I/O 浪费'],
          ],
        },
      ],
      takeaways: [
        '线上偶发 SQL 卡顿（抖动），很大概率是 **Redo Log 写满** 或 **Buffer Pool 淘汰大量脏页** 引发了同步刷脏。',
        '针对 SSD 磁盘务必调大 `innodb_io_capacity`（默认 200 是按老机械盘设的），并确认 `innodb_flush_neighbors = 0`。',
        '**Doublewrite Buffer** 解决 16KB 数据页 vs 4KB OS 页的 **部分写失效** 问题；因为双写区是 **顺序写**，额外开销远小于收益，切勿轻易关闭（除非底层使用 ZFS 等原生支持原子写的存储）。',
      ],
      quiz: [
        {
          q: '为什么 InnoDB 已经有了 Redo Log，刷脏页时仍然需要 Doublewrite Buffer（双写缓冲）？',
          options: [
            'Redo Log 只能恢复 `INSERT`，不能恢复 `UPDATE`',
            'Redo Log 是基于完整页的物理增量日志；若 16KB 页在写磁盘时因断电只写了一半（部分写失效），基页本身已损坏，必须先用 Doublewrite 里的完整页副本还原，才能重放 Redo Log',
            'Doublewrite Buffer 用于替代 Binlog 实现主从复制',
            'Doublewrite Buffer 可以把随机读变成顺序读',
          ],
          answer: 1,
          explain: 'Redo Log 依赖一个完好无损的基准页才能重放增量修改；Doublewrite 通过顺序写保留了完整页副本，专门用于修复半写页。',
        },
        {
          q: '一台配备高性能 NVMe SSD 的 MySQL 8.0 服务器，业务写压大时每隔几分钟就出现一次长达 2 秒的写入卡顿，最值得第一时间检查的刷脏参数是？',
          options: [
            '`innodb_io_capacity` 是否仍停留在极小的默认值 200，导致后台刷脏跟不上写入速度、周期性撞到 Redo Log 上限',
            '`wait_timeout` 是否设为了 28800',
            '`max_allowed_packet` 是否为 64MB',
            '`innodb_file_per_table` 是否为 ON',
          ],
          answer: 0,
          explain: '默认 `innodb_io_capacity = 200` 远远低估了 NVMe SSD 的能力，导致平时后台刷脏慢吞吞，等脏页或 Redo 攒满就强制同步刷脏造成剧烈毛刺。',
        },
        {
          q: 'Doublewrite Buffer 会把每个脏页写两遍磁盘，因此会导致磁盘随机写 I/O 直接翻倍。',
          answer: false,
          explain: '虽然数据写了两次，但写入 Doublewrite 磁盘区是 **批量顺序写**（性能极高），真正开销通常只有 5%～10%，绝不是随机写翻倍。',
        },
      ],
    },

    /* ==================== GROUP 3: 索引内核与查询调优 ==================== */
    {
      id: 'bplus-tree',
      title: 'B+ 树索引、聚簇索引与页分裂',
      group: 'index',
      summary: 'InnoDB 用矮胖的 B+ 树组织聚簇与二级索引，把千万级查询压进 3 次磁盘 I/O 内。',
      hook: '为什么数据库索引偏偏选了 B+ 树，不用 O(1) 的哈希表或红黑树？又为什么用随机 UUID 当主键会让写入越跑越慢、表体积莫名膨胀？',
      difficulty: 2,
      minutes: 20,
      tags: ['B+树', '聚簇索引', '回表', '页分裂'],
      prereq: ['tablespace-page', 'row-format'],
      related: ['composite-index', 'innodb-locks', 'buffer-pool'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '从磁盘读一次页就像 **专程跑一趟远郊仓库**。红黑树每步只分 2 叉，1000 万本书要跑 24 趟；**B+ 树每个 16KB 路牌页能塞进上千个指向下一层的路标**，3 趟就能精准定位任何一本书，而且底层书架按编号连成双向走廊，范围搬书一路顺扫即可。',
        },
        {
          type: 'chart',
          title: '存储介质随机读延迟对比（对数刻度：为什么减少 I/O 次数是第一铁律）',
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
          caption: '内存与磁盘存在 2～5 个数量级差距；B+ 树的核心使命就是压低树高，把随机磁盘读降到 1～3 次（且根/分支页通常常驻 Buffer Pool）',
        },
        {
          type: 'mermaid',
          title: '聚簇索引（主键即表）vs 二级索引（以及回表过程）',
          code: `
            flowchart TB
              subgraph Sec["二级索引 idx_user_id (按 user_id 排序)"]
                S1["非叶子页<br/>(user_id + 页号指针)"] --> S2["叶子页 (双向链表)<br/>user_id=10086 → 主键 id=42"]
              end
              subgraph Clu["聚簇索引 PRIMARY (按主键 id 排序)"]
                P1["非叶子页<br/>(id + 页号指针)"] --> P2["叶子页 (双向链表)<br/>id=42 | user_id=10086 | status='PAID' | amount=29900"]
              end
              S2 -.->|"回表：拿着主键 id=42<br/>再查一次聚簇索引取完整行"| P1
          `,
        },
        {
          type: 'compare',
          title: 'B+ 树 vs B 树 vs 哈希表 vs 红黑树',
          items: [
            {
              title: 'B+ 树',
              tag: 'InnoDB 唯一主力',
              pros: ['非叶子不存行数据，单页扇出 ～1170，3 层存约 2000 万行', '叶子双向链表，范围扫描与 `ORDER BY` 极快', '查询路径稳定，均落叶子'],
              cons: ['随机主键插入会引发页分裂与空间碎片'],
              verdict: '磁盘型通用 OLTP 数据库最优解',
            },
            {
              title: 'B 树',
              pros: ['热数据若恰在非叶子节点可提前返回'],
              cons: ['非叶子存完整行导致单页能放的指针骤减，树高变高、I/O 增多', '范围扫描需中序遍历反复上下跳'],
              verdict: '磁盘页利用率不如 B+ 树',
            },
            {
              title: '哈希表',
              pros: ['精确等值查询 O(1)'],
              cons: ['完全不支持范围查询（`>` / `BETWEEN`）、排序与最左前缀'],
              verdict: 'InnoDB 仅在内存用 **自适应哈希索引（AHI）** 做高频等值加速补充',
            },
          ],
        },
        {
          type: 'details',
          summary: '动手算一遍：为什么 3 层 B+ 树就能装下约 2000 万行数据？',
          md: `
            假设每条完整业务行约 **1KB**，主键为 \`BIGINT\`（8B），页号指针 6B：
            1. **非叶子节点**：每个目录项占 \`8 + 6 = 14B\`，单个 16KB 页（留头部和余量约 15KB）可放 \`15360 / 14 ≈ 1100\` 个指针；
            2. **叶子节点**：每个 16KB 页大约存放 \`15\` 条 1KB 行记录；
            3. **3 层总容量**：\`1100 × 1100 × 15 ≈ 1815 万行\`！
            而且根节点和第 2 层目录页体积很小（几 MB 到几十 MB），几乎 **100% 常驻 Buffer Pool**，实际查 2000 万行大表往往只需 **1 次甚至 0 次磁盘 I/O**。
          `,
        },
        {
          type: 'callout',
          style: 'warn',
          md: '**为什么线上严禁用随机 UUIDv4 当 InnoDB 主键？** 两个致命伤：① 随机写入会频繁插进已满的数据页中间，触发 **页分裂（Page Split）**——把一页拆成两页、移动一半数据并留下大量空洞（页填充率跌到 50%～70%）；② UUID 占 36 字节（比 8 字节 `BIGINT` 大 4.5 倍），而 **所有二级索引的叶子节点都存主键值**，会导致整库所有二级索引体积成倍暴涨！分布式 ID 推荐趋势递增方案（雪花算法 / ULID / UUIDv7）。',
        },
      ],
      takeaways: [
        'B+ 树非叶子页只存键值和页号，扇出上千，3 层即可支撑千万级数据，且叶子双向链表天然适配范围查询。',
        'InnoDB **表即聚簇索引**（叶子存整行）；二级索引叶子存 **主键值**，查非索引列必须回表。',
        '主键应尽量 **短小且趋势递增**（`BIGINT` 自增或趋势递增 ID），以减少页分裂并缩小所有二级索引的体积。',
      ],
      quiz: [
        {
          q: '为什么在 InnoDB 中，把主键从 `VARCHAR(36)` 的随机 UUID 换成自增 `BIGINT`（8 字节），不仅主键索引变小，**所有二级索引** 也会跟着显著变小？',
          options: [
            '二级索引不能和 UUID 共存',
            'InnoDB 二级索引的叶子节点存的不是物理行地址，而是该行的主键值；主键越短，每条二级索引记录就越小，单页能放更多索引项',
            '`BIGINT` 启用了特殊的压缩算法',
            '二级索引会自动复用主键的数据页',
          ],
          answer: 1,
          explain: 'InnoDB 二级索引叶子存的是 `(索引列值, 主键值)`，以便聚簇页分裂移动行位置时不必跟着修改所有二级索引。因此主键长度直接放大每一棵二级索引的体积。',
        },
        {
          q: '以下哪些操作容易导致 InnoDB 聚簇索引频繁发生 **页分裂（Page Split）**？（多选）',
          options: [
            '使用完全随机的 UUIDv4 作为主键持续写入',
            '按自增主键顺序末尾追加插入',
            '频繁把一条记录里原本很短的 `VARCHAR` 更新为很长的字符串，导致原页放不下',
            '只执行 `SELECT` 主键等值查询',
          ],
          answer: [0, 2],
          explain: '随机主键会插入已满的中间页触发分裂；更新把变长列撑大导致当前页溢出同样可能引发页分裂。自增主键顺序写只在尾部开新页，几乎不分裂。',
        },
        {
          q: 'InnoDB 中如果发生了大量随机删除导致表出现严重空洞碎片，可以通过 `ALTER TABLE t ENGINE=InnoDB`（或 `OPTIMIZE TABLE t`）在线重建表来收缩空间。',
          answer: true,
          explain: '重建表会按主键顺序重新生成紧凑的聚簇索引（页填充率回到默认的约 15/16）并替换旧表空间文件，释放空洞空间（MySQL 5.6+ 支持 In-Place 重建，但大表仍需注意磁盘余量与 MDL 锁）。',
        },
      ],
    },

    {
      id: 'composite-index',
      title: '联合索引、覆盖索引与索引下推',
      group: 'index',
      summary: '掌握联合索引的排序规律与最左前缀、覆盖索引、ICP、MRR，避开 8 大索引失效陷阱。',
      hook: '联合索引 `(a, b, c)` 上查 `WHERE a = 1 AND b > 10 AND c = 5`，`c` 列到底有没有用到索引？它又是如何靠 ICP 少回几万次表的？',
      difficulty: 2,
      minutes: 20,
      tags: ['联合索引', '最左前缀', '覆盖索引', 'ICP', 'MRR'],
      prereq: ['bplus-tree'],
      related: ['join-sort-engine', 'explain-slow-query', 'executor'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '联合索引 `(省, 市, 区)` 就像一本 **按“省 → 市 → 区”排好序的通讯录**：先找 `浙江省`，里面所有城市有序排好；再找 `杭州市`，里面所有区县有序排好。如果你直接找 `WHERE 市 = 杭州`（跳过省），只能翻遍全国；如果你查 `WHERE 省 = 浙江 AND 市 > 杭州 AND 区 = 西湖`，跨了多个城市后“区”整体就不再连续有序了，但翻每一条时至少能直接看一眼通讯录上的“区”字再决定要不要去翻正文（这就是 ICP）！',
        },
        {
          type: 'mermaid',
          title: '索引下推（ICP）如何大幅减少回表次数',
          code: `
            flowchart TB
              Q["查询：WHERE a = 1 AND b > 10 AND c = 5<br/>联合索引 idx_abc(a, b, c)"]
              Q --> NoICP["无 ICP (旧模式)<br/>引擎用 (a=1, b>10) 定位后<br/>全部回表读整行 → Server 层再判 c=5"]
              Q --> WithICP["开启 ICP (MySQL 5.6+ 默认)<br/>引擎直接在 idx_abc 叶子页先判断 c=5<br/>不满足直接跳过，仅对满足的行回表！"]
              NoICP --> Cost1["若命中 5000 行仅 10 行 c=5：<br/>回表 5000 次！"]
              WithICP --> Cost2["同样数据：<br/>仅回表 10 次！Extra 见 Using index condition"]
          `,
        },
        {
          type: 'cards',
          title: '二级索引四大提速杀器',
          cols: 2,
          items: [
            { icon: '🎯', title: '覆盖索引 (Covering Index)', md: '查询所需的所有列全部包含在二级索引中（含隐式携带的主键 `id`），**完全零回表**，`EXPLAIN` 的 `Extra` 显示 `Using index`。' },
            { icon: '⬇️', title: '索引下推 (ICP)', md: '范围截断或 `LIKE \'abc%\'` 后的索引列过滤条件直接下推到 InnoDB 引擎层在回表前过滤，`Extra` 显示 `Using index condition`。' },
            { icon: '📦', title: 'MRR (Multi-Range Read)', md: '当二级索引需要大量回表时，先收集一批主键 `id` 到 `read_rnd_buffer` **排序后再集中回表**，把聚簇索引的随机磁盘读变成近似顺序读！' },
            { icon: '✂️', title: '前缀索引 & 倒序索引 (8.0)', md: '长字符串可建前缀索引 `idx(email(10))`（注意不支持覆盖索引和排序）；MySQL 8.0 真正支持 **降序索引** `KEY(a ASC, b DESC)`，解决混合方向排序。' },
          ],
        },
        {
          type: 'table',
          title: '生产最高频的 8 大索引失效/退化陷阱',
          headers: ['反例写法', '失效原因', '正确改写'],
          rows: [
            ['`WHERE DATE(created_at) = \'2026-01-01\'`', '对索引列施加 **函数**，破坏了 B+ 树原值有序性', '`WHERE created_at >= \'2026-01-01 00:00:00\' AND created_at < \'2026-01-02 00:00:00\'`'],
            ['`WHERE age + 1 = 20`', '对索引列做 **算术运算**', '`WHERE age = 19`'],
            ['`WHERE phone = 13800138000`（列是 VARCHAR）', '**隐式类型转换**！MySQL 会对字符串列做 `CAST(phone AS DOUBLE)` 导致全表扫描', '`WHERE phone = \'13800138000\'`（类型严格对齐！）'],
            ['`WHERE name LIKE \'%张%\'`', '前导通配符破坏最左前缀有序性', '前缀匹配 `LIKE \'张%\'`，全文检索走 Elasticsearch 或全文索引'],
            ['`WHERE a = 1 OR d = 2`（`d` 无索引）', '`OR` 右侧无索引导致合并失效退化全扫', '给 `d` 建索引或改写为 `UNION ALL`'],
            ['`WHERE b = 2`（联合索引 `(a, b)`）', '违背最左前缀原则（注：8.0 对低基数 `a` 偶尔可触发 **Index Skip Scan**）', '调整联合索引顺序或单建 `b` 索引'],
            ['`WHERE a = 1 AND b > 5 AND c = 3`', '范围列 `b` 右侧的 `c` 无法用于 B+ 树索引定位（但可走 ICP 过滤；`>=` 与 `IN` 视场景不同）', '把等值列放左边、范围列放最右：`(a, c, b)`'],
            ['关联表两列字符集/校对规则不一致', '如一张表 `utf8mb4_0900_ai_ci`，另一张 `utf8mb4_general_ci`，关联时发生隐式转换', '全库统一字符集与校对规则'],
          ],
        },
        {
          type: 'flip',
          title: '联合索引设计口诀翻翻卡（点击翻面）',
          items: [
            { front: '联合索引列顺序怎么排？', back: '**① 等值查询列放前面，范围查询列放最后**；② 同为等值列，优先把 **区分度（选择性）高** 或 **最常单独查询** 的列放左侧；③ 兼顾 `ORDER BY` 避免 `filesort`。' },
            { front: '`WHERE b = 2 AND a = 1` 能走 `(a, b)` 吗？', back: '**能！** SQL 优化器会自动重排 `AND` 两侧的等值条件顺序，与书写先后无关。' },
            { front: '`WHERE a = 1 AND b IN (2, 3) AND c = 4` 里 `c` 能走索引查找吗？', back: '**能！** 在 MySQL 里 `IN` 列表被拆成多个等值点（`b=2` 和 `b=3`）分别在 B+ 树里定位，因此右侧 `c` 依然能参与索引查找（与 `>` / `<` 不同）。' },
          ],
        },
      ],
      takeaways: [
        '联合索引设计黄金法则：**等值在前、范围在后、高频/高区分度靠左、尽量覆盖查询列**。',
        '**覆盖索引** 彻底消灭回表；**索引下推（ICP）** 在引擎层提前过滤，减少无效回表；**MRR** 通过主键排序把随机回表变顺序读。',
        '线上最隐蔽的索引杀手是 **隐式类型转换**（字符串列传数字）和 **表间字符集/校对规则不一致**，务必通过 `EXPLAIN` 验证。',
      ],
      quiz: [
        {
          q: '表 `orders` 的 `order_no` 字段类型是 `VARCHAR(32)` 且建有唯一索引。执行 `SELECT * FROM orders WHERE order_no = 20260101001`（没加引号）会发生什么？',
          options: [
            '正常走唯一索引，因为数字可以自动转字符串',
            '触发隐式类型转换，相当于对索引列执行 `CAST(order_no AS DOUBLE)`，导致索引失效、退化为全表扫描',
            '直接语法报错',
            '触发索引下推加速',
          ],
          answer: 1,
          explain: 'MySQL 的比较规则中，字符串和数字比较时是把 **字符串转成数字**，相当于在索引列上套了函数，直接破坏 B+ 树索引导致全表扫描！反过来数字列传字符串则不会失效（转换发生在常量侧）。',
        },
        {
          q: '表上有联合索引 `idx(a, b, c)`，且表里还有未建索引的列 `d`。执行 `SELECT d FROM t WHERE a = 1 AND b > 10 AND c = 5`，关于 `c = 5` 的说法正确的是？',
          options: [
            '`c` 可以用于 B+ 树快速范围定位，缩小索引扫描区间',
            '`c` 无法用于缩小 B+ 树扫描区间，但在开启 ICP（默认开启）时，InnoDB 会在二级索引页里直接用 `c = 5` 过滤后再决定是否回表取 `d`',
            '`c` 完全没有任何作用，必须全部回表交给 Server 层过滤',
            '这条语句会触发覆盖索引',
          ],
          answer: 1,
          explain: '因为 `b > 10` 是开区间范围查询，`c` 在索引树中整体无序，无法用于定位起止边界；但 `c` 本身就在二级索引叶子节点里，ICP 可以在回表前直接判掉不符合 `c = 5` 的行，大幅减少回表。',
        },
        {
          q: '如果已经建立了联合索引 `(a, b, c)`，通常就不需要再额外单独建立 `(a)` 和 `(a, b)` 这两个冗余索引。',
          answer: true,
          explain: '根据最左前缀原则，`(a, b, c)` 天然覆盖了 `(a)` 和 `(a, b)` 的查找能力；删除冗余索引可以显著降低写入维护成本和磁盘/内存占用。',
        },
      ],
    },

    {
      id: 'join-sort-engine',
      title: 'JOIN、ORDER BY 与 GROUP BY 执行内核',
      group: 'index',
      summary: '揭秘多表关联（INLJ / Hash Join）、文件排序（全字段 vs rowid）与临时表聚合的底层代价。',
      hook: '为什么同样是两表 `JOIN`，被驱动表漏建一个索引就慢了 1000 倍？`EXPLAIN` 里看到 `Using filesort` 一定意味着用了磁盘文件排序吗？',
      difficulty: 3,
      minutes: 20,
      tags: ['Hash Join', 'NLJ', 'filesort', '临时表'],
      prereq: ['parser-optimizer', 'composite-index'],
      related: ['explain-slow-query', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'compare',
          title: 'MySQL 三代 JOIN 算法演进（重点看 8.0 Hash Join）',
          items: [
            {
              title: 'Index Nested-Loop Join (INLJ)',
              tag: '有索引首选',
              md: '遍历驱动表每行，拿关联键去 **被驱动表的索引** 查匹配行。',
              pros: ['复杂度 O(N × log M)，百万级关联毫秒完成', '流式输出，搭配 `LIMIT` 可提前结束'],
              cons: ['要求被驱动表的关联列必须有高效索引'],
              verdict: '永远让 **过滤后结果集更小的表** 做驱动表，且保证被驱动表关联键有索引',
            },
            {
              title: 'Hash Join (MySQL 8.0.18+)',
              tag: '无索引等值关联替代 BNL',
              md: '把小表（Build 表）读入内存 `join_buffer_size` 构建哈希表，再扫大表逐行 O(1) 探测匹配。',
              pros: ['彻底取代了 O(N×M) 的慢速 Block Nested-Loop (BNL)', '无索引等值关联速度提升几十上百倍'],
              cons: ['内存放不下时会分片溢写临时磁盘文件', 'MySQL 8.0.20 起已全面支持外连接、半连接及非等值连接'],
              verdict: '8.0 下无索引大表分析型关联的救星，但 OLTP 高频 SQL 仍应建索引走 INLJ',
            },
            {
              title: 'Block Nested-Loop (BNL)',
              tag: '8.0.20 已移除',
              md: '旧版无索引时把驱动表分批塞入 `join_buffer`，每批把被驱动表全扫一遍做内存笛卡尔比对。',
              pros: ['减少被驱动表读盘次数'],
              cons: ['CPU 比对次数仍是 N × M，极易把单核 CPU 打爆！'],
              verdict: 'MySQL 5.7 运维遇到 `Using join buffer (Block Nested Loop)` 必须立刻补索引',
            },
          ],
        },
        {
          type: 'section',
          title: 'ORDER BY 内核：Using filesort 的两种排序模式',
          md: '澄清一个常见误解：**`Using filesort` 并不一定用磁盘文件！** 它只是表示无法直接利用索引的有序性，必须经过排序算子（Sort Buffer）。如果待排序数据小于 `sort_buffer_size`（默认 256KB～2MB），纯内存快排搞定；放不下才切分多个临时文件做 **外部归并排序**。',
        },
        {
          type: 'tabs',
          tabs: [
            {
              label: '全字段排序（默认优先）',
              md: `
                把 \`SELECT\` 需要返回的所有字段连同排序键一起放进 \`sort_buffer\`，排完序直接返回给客户端，**无需二次回表**。
                - 触发条件：单行待排序字段总长度 ≤ \`max_length_for_sort_data\`（默认 4096 字节）。
                - 缺点：如果你写了 \`SELECT *\`，单行很胖，\`sort_buffer\` 很快爆掉被迫走磁盘临时文件归并！
              `,
            },
            {
              label: 'rowid 排序（宽行省内存）',
              md: `
                当单行长度超过 \`max_length_for_sort_data\` 时，MySQL 只把 **排序键 + 主键 id** 放进 \`sort_buffer\`。
                - 优点：\`sort_buffer\` 能装下多得多的行，减少磁盘外部排序；
                - 代价：排完序后必须拿着排好序的主键 \`id\` **再回聚簇索引查一遍整行**！
              `,
            },
            {
              label: '优先队列排序（LIMIT N 专属优化）',
              md: `
                当你写 \`ORDER BY score DESC LIMIT 10\` 时，MySQL 不会把 100 万行全排序，而是用大小为 10 的 **堆（优先队列）** 维护 Top 10，内存消耗极小且几乎不触发磁盘归并——但如果是深分页 \`LIMIT 100000, 10\`，堆大到装不下还是会退化。
              `,
            },
          ],
        },
        {
          type: 'mermaid',
          title: 'ORDER BY 与 GROUP BY 的三条优化路径',
          code: `
            flowchart LR
              Start["含 ORDER BY / GROUP BY 的查询"] --> CheckIdx{"索引本身是否已按<br/>排序/分组列有序？"}
              CheckIdx -->|"是（最优）"| IdxScan["直接顺着索引读出<br/>零排序 / 零临时表！"]
              CheckIdx -->|"否"| MemCheck{"Sort Buffer / TempTable<br/>内存是否装得下？"}
              MemCheck -->|"装得下"| MemOp["内存排序 / 内存临时表<br/>(8.0 默认 TempTable 引擎)"]
              MemCheck -->|"超出上限"| DiskOp["磁盘外部归并 / 磁盘临时表<br/>(性能断崖下跌！)"]
          `,
        },
        {
          type: 'callout',
          style: 'tip',
          md: 'MySQL 8.0 中 `GROUP BY` 取消了隐式排序（不再默认帮你 `ORDER BY` 省去了不少额外排序），且内部内存临时表默认引擎从 `MEMORY` 升级为 **`TempTable`**（变长字段不再按最大长度定长分配内存，内存利用率高得多，超过 `temptable_max_ram` 默认 1GB 才转磁盘 InnoDB 临时表）。',
        },
      ],
      takeaways: [
        '多表 JOIN 铁律：**小结果集驱动大表，且被驱动表的关联列必须建索引**（走 INLJ）；MySQL 8.0.18+ 无索引关联已由 **Hash Join** 取代慢速 BNL。',
        '`Using filesort` 意思是“需要额外排序”，不一定落盘；严禁在排序 SQL 里乱写 `SELECT *`，避免撑爆 `sort_buffer_size` 触发磁盘归并。',
        '消除 `Using filesort` 和 `Using temporary` 的终极武器，是让联合索引同时覆盖过滤条件与 `ORDER BY / GROUP BY` 列。',
      ],
      quiz: [
        {
          q: '在 `EXPLAIN` 输出的 `Extra` 列看到 `Using filesort`，以下理解正确的是？',
          options: [
            '一定发生了磁盘临时文件排序',
            '说明无法直接利用索引顺序，需要借助 `sort_buffer` 排序；若数据量小于 `sort_buffer_size` 则在纯内存完成，超了才使用磁盘临时文件归并',
            '说明表文件损坏需要修复',
            '说明正在使用 Hash Join',
          ],
          answer: 1,
          explain: '`filesort` 是历史命名，本质指“索引外排序”，并不等于一定会写磁盘文件；可以通过 `optimizer_trace` 里的 `number_of_tmp_files` 确认是否真的落盘。',
        },
        {
          q: '关于两表关联 `A INNER JOIN B ON A.uid = B.uid`（两表都无过滤条件，A 表 1 万行、B 表 500 万行，且 B.uid 有索引），下列说法正确的是？',
          options: [
            '应当用 B 表驱动 A 表，因为 B 表更大',
            '应当用 A 表（小表）驱动 B 表，外层循环 1 万次、每次在 B.uid 索引树做 O(log M) 查找，总成本远低于反向驱动',
            '两表谁驱动谁成本完全一样',
            'MySQL 会强制拒绝执行',
          ],
          answer: 1,
          explain: 'INLJ 总扫描行数近似为 `N + N * log2(M)`，把更小的表放在外层作为驱动表（`N` 小）能把树搜索次数和外层扫描压到最低。',
        },
        {
          q: '写 `SELECT * FROM orders WHERE user_id = 10086 ORDER BY amount` 相比只查 `SELECT id, amount`，为什么更容易拖慢排序性能？',
          options: [
            '`SELECT *` 会关闭优化器',
            '查出的冗余宽字段会把每条记录撑大，导致 `sort_buffer` 装不下而触发磁盘外部归并，或超过 `max_length_for_sort_data` 退化为 rowid 排序增加大量二次回表',
            '`SELECT *` 不能配合 `ORDER BY` 使用',
            '`SELECT *` 会给整张表加写锁',
          ],
          answer: 1,
          explain: '列越少单行越瘦，既容易留在全字段内存排序中避免落盘，也有机会命中覆盖索引彻底免去回表。',
        },
      ],
    },

    {
      id: 'explain-slow-query',
      title: 'EXPLAIN 深度解读与慢查询治理',
      group: 'index',
      summary: '精通 EXPLAIN / EXPLAIN ANALYZE 各列含义，系统攻克深分页、COUNT(*) 与慢 SQL 治理。',
      hook: '为什么 `LIMIT 1000000, 20` 明明只返回 20 条却要跑 8 秒？`EXPLAIN` 里的 `key_len` 到底怎么帮我们一眼看穿联合索引命中了第几列？',
      difficulty: 3,
      minutes: 22,
      tags: ['EXPLAIN', 'EXPLAIN ANALYZE', 'key_len', '深分页', 'COUNT'],
      prereq: ['composite-index', 'join-sort-engine'],
      related: ['parser-optimizer', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'table',
          title: 'EXPLAIN 核心列速查（重点盯这 6 列）',
          headers: ['列名', '看什么', '性能红灯与调优信号'],
          rows: [
            ['`type`', '访问类型，从优到劣：`system > const > eq_ref > ref > range > index > ALL`', '生产高频 SQL 至少应达到 **`range` 或 `ref`**；出现 `ALL`（全表扫）或大表 `index`（全索引树扫）立刻拉响警报'],
            ['`key` & `possible_keys`', '实际选用的索引 vs 候选索引', '候选有索引但 `key` 为 `NULL`，说明优化器嫌回表太贵放弃了索引或发生了隐式转换'],
            ['`key_len`', '实际用到索引的字节长度（含 NULL 标记 1B + 变长长度 2B）', '**精准判断联合索引命中了前几列**！如 `(INT NOT NULL, BIGINT NULL)` 满用是 `4 + (8+1) = 13` 字节'],
            ['`rows` & `filtered`', '预估要扫描的行数，以及被表条件过滤后剩余百分比', '`rows` 越大越危险；`rows` 很大但 `filtered` 很小（如 5%）说明缺少高区分度索引'],
            ['`Extra`', '额外执行细节', '绿灯：`Using index`（覆盖索引）、`Using index condition`（ICP）；红灯：`Using filesort`、`Using temporary`'],
          ],
        },
        {
          type: 'code',
          lang: 'sql',
          title: 'MySQL 8.0.18+ 神器：EXPLAIN ANALYZE（实测真实耗时与行数）',
          code: `
            -- EXPLAIN 只给“估算值”，EXPLAIN ANALYZE 会真正执行并打印每一步的真实耗时与行数！
            EXPLAIN ANALYZE
            SELECT o.id, o.amount
            FROM orders o
            WHERE o.user_id = 10086 AND o.status = 'PAID'
            ORDER BY o.created_at DESC
            LIMIT 20;
            -- 输出片段示例：
            -- -> Limit: 20 row(s)  (actual time=0.085..0.142 rows=20 loops=1)
            --     -> Index lookup on o using idx_user_status_time (user_id=10086, status='PAID')
            --        (cost=12.40 rows=45) (actual time=0.082..0.138 rows=20 loops=1)
          `,
          highlight: [2, 9, 10],
          notes: [
            { line: 2, text: '注意：`EXPLAIN ANALYZE` 会真正执行 SQL（对写语句不要直接跑，或包在测试事务里 `ROLLBACK`）。' },
            { line: 9, text: '`actual time=0.085..0.142` 分别表示吐出第一行和全部 20 行的真实毫秒耗时。' },
            { line: 10, text: '把 `cost / rows`（优化器估算）与 `actual rows`（真实扫描）对比，一眼揪出统计信息失真！' },
          ],
        },
        {
          type: 'compare',
          title: '高频痛点 1：深分页 `LIMIT 1000000, 20` 为什么慢？怎么改？',
          items: [
            {
              title: '原生深分页（反例）',
              tag: '越翻越慢',
              md: '`SELECT * FROM orders ORDER BY id LIMIT 1000000, 20`',
              cons: ['MySQL 必须老老实实扫描并 **回表** 取出前 1000020 条完整行，然后把前 100 万条全扔掉，只吐最后 20 条！'],
              verdict: '百万偏移量耗时数秒，极易拖垮数据库',
            },
            {
              title: '游标分页 / Seek Method（最优）',
              tag: 'O(log N) 恒定毫秒',
              md: '`SELECT * FROM orders WHERE id > 9823410 ORDER BY id LIMIT 20`',
              pros: ['直接沿 B+ 树定位到上一页最后一条 `id`，只扫 20 行，翻到第 10 万页也是 1ms！'],
              cons: ['不支持任意跳页（如直接跳到第 500 页），适合瀑布流/上一页下一页'],
              verdict: '移动端列表与导出任务首选',
            },
            {
              title: '延迟关联（需支持跳页时）',
              tag: '覆盖索引免百万次回表',
              md: '`SELECT o.* FROM orders o JOIN (SELECT id FROM orders WHERE status=\'PAID\' ORDER BY id LIMIT 1000000, 20) t ON o.id = t.id`',
              pros: ['子查询全程走 **覆盖索引** 只取 20 个 `id`，零回表；外层仅对这 20 个 `id` 回表 20 次！'],
              cons: ['仍需在二级索引页里顺序扫过 100 万个索引项（但在内存里极快）'],
              verdict: '后台管理页必须支持跳页时的标准方案',
            },
          ],
        },
        {
          type: 'details',
          summary: '高频痛点 2：InnoDB 中 COUNT(*) / COUNT(1) / COUNT(col) 谁最快？',
          md: `
            因为 InnoDB 支持 MVCC，同一时刻不同事务能看到的行数不同，所以 **绝不可能** 像 MyISAM 那样存一个静态总行数。执行全表 \`COUNT(*)\` 时，优化器会自动挑选 **体积最小的二级索引树**（比聚簇索引页少得多！）去扫一遍计数。

            性能排序：**\`COUNT(*) ≈ COUNT(1) > COUNT(主键id) > COUNT(普通非空列) > COUNT(可空列)\`**
            - \`COUNT(*)\` 是 SQL 标准且被 MySQL 专门优化，**不取字段值**，按行直接累加；
            - \`COUNT(可空列)\` 需要把每行的该列解析出来判 \`IS NOT NULL\`，开销最大。
            - **千万级大表要展示总数怎么办？** 精确值用独立计数表（同事务更新）或 Redis（准实时）；模糊值直接读 \`information_schema.TABLES\` 里的 \`TABLE_ROWS\` 估算值。
          `,
        },
      ],
      takeaways: [
        '读懂 `EXPLAIN` 的核心是 `type`、`key`、`key_len`、`rows`、`Extra`；MySQL 8.0 优先用 `EXPLAIN ANALYZE` 拿真实耗时与行数对比估算偏差。',
        '深分页慢的根因是“扫描并抛弃大量回表行”，用 **游标分页（`WHERE id > last_id`）** 彻底根治，必须跳页时用 **覆盖索引延迟关联**。',
        '慢查询治理标准闭环：开启慢日志（`long_query_time = 0.5～1s`）→ `pt-query-digest` 按总耗时排名抓取 Top SQL → `EXPLAIN ANALYZE` 定位根因 → 索引/改写/业务拆解。',
      ],
      quiz: [
        {
          q: '表上有联合索引 `idx(a, b)`，其中 `a` 是 `INT NOT NULL`（4B），`b` 是 `INT NULL`（4B + 1B NULL 标记）。某查询 `EXPLAIN` 显示 `key = idx` 且 `key_len = 4`，说明什么？',
          options: [
            '只用到了联合索引的第 1 列 `a`，第 2 列 `b` 没有参与索引查找',
            '`a` 和 `b` 两列都用到了索引查找',
            '总共扫描了 4 行数据',
            '索引长度不足发生了截断',
          ],
          answer: 0,
          explain: '`a`（INT NOT NULL）占 4 字节，`b`（INT NULL）占 5 字节；若两列都用于索引查找，`key_len` 应为 `4 + 5 = 9`。`key_len = 4` 精准说明只有 `a` 用到了索引查找。',
        },
        {
          q: '为什么“延迟关联”写法能把深分页 `LIMIT 500000, 20` 加速数倍甚至数十倍？',
          options: [
            '它跳过了 `ORDER BY` 排序',
            '内层子查询只查主键 `id` 命中覆盖索引，避免了前 50 万行的随机回表 I/O，只对最终需要的 20 行做回表',
            '它把查询结果放进了 Query Cache',
            '它自动把分页改成了 Hash Join',
          ],
          answer: 1,
          explain: '原语句对被抛弃的 50 万行全都做了随机回表，是最大的 I/O 杀手；延迟关联让内层在紧凑的二级索引页内完成偏移定位，把 500020 次回表降为 20 次。',
        },
        {
          q: '在 InnoDB 中，`SELECT COUNT(1)` 的执行速度一定明显快于 `SELECT COUNT(*)`。',
          answer: false,
          explain: 'MySQL 官方文档明确指出 InnoDB 对 `COUNT(*)` 和 `COUNT(1)` 的处理方式完全等价，都会挑最小的二级索引树扫描计数且不读取行字段值；推荐使用标准写法 `COUNT(*)`。',
        },
      ],
    },

    /* ==================== GROUP 4: 事务、MVCC 与锁算法 ==================== */
    {
      id: 'acid-isolation',
      title: '事务 ACID 与四种隔离级别',
      group: 'tx',
      summary: '拆解 ACID 对应的 InnoDB 底层支柱，厘清脏读、不可重复读、幻读与 RR 的真实边界。',
      hook: '教科书都说 MySQL 默认的 **可重复读（RR）** 能解决幻读，为什么面试官却说“RR 并没有 100% 彻底解决幻读”？',
      difficulty: 2,
      minutes: 15,
      tags: ['ACID', '隔离级别', '幻读', 'RC vs RR'],
      prereq: ['mysql-arch'],
      related: ['mvcc', 'innodb-locks', 'redo-log', 'undo-log'],
      blocks: [
        {
          type: 'cards',
          title: 'ACID 分别靠 InnoDB 的哪块砖撑起来？',
          cols: 4,
          items: [
            { icon: '⚛️', title: 'A · 原子性 (Atomicity)', md: '靠 [[undo-log|Undo Log]] 保证：事务中途失败或 `ROLLBACK` 时，按反向日志把已改数据全部恢复原状。' },
            { icon: '💾', title: 'D · 持久性 (Durability)', md: '靠 [[redo-log|Redo Log]] + [[flush-doublewrite|Doublewrite]] 保证：提交即顺序写日志落盘，断电重启也能前滚恢复。' },
            { icon: '🛡️', title: 'I · 隔离性 (Isolation)', md: '靠 [[mvcc|MVCC]]（读写并发）+ [[innodb-locks|行锁/间隙锁]]（写写并发）共同实现。' },
            { icon: '⚖️', title: 'C · 一致性 (Consistency)', md: '终极目标！由 A/I/D 与数据库约束（主键/唯一键）以及业务代码逻辑共同达成。' },
          ],
        },
        {
          type: 'table',
          title: 'SQL 标准四种隔离级别与 InnoDB 表现对照',
          headers: ['隔离级别', '脏读', '不可重复读', '幻读', 'InnoDB 底层实现机制'],
          rows: [
            ['读未提交 (RU)', '❌ 可能', '❌ 可能', '❌ 可能', '普通 `SELECT` 直接读最新行数据，不建 ReadView'],
            ['读已提交 (RC)', '✅ 避免', '❌ 可能', '❌ 可能', '**每条快照读** 生成新 ReadView；行锁 **无间隙锁**（仅外键/唯一冲突检测时除外）'],
            ['可重复读 (RR · 默认)', '✅ 避免', '✅ 避免', '⚠️ 极大程度避免', '**事务首次快照读** 生成并复用 ReadView；当前读靠 **Next-Key Lock** 锁间隙'],
            ['串行化 (Serializable)', '✅ 避免', '✅ 避免', '✅ 避免', '普通 `SELECT` 自动转为 `SELECT ... FOR SHARE` 加共享锁，读写互斥'],
          ],
        },
        {
          type: 'steps',
          title: '硬核拆解：RR 下究竟什么场景还会撞见“幻读”？',
          code: {
            lang: 'sql',
            code: `
              -- 初始表内只有 id = 1，没有 id = 5（隔离级别：RR）
              -- 事务 A：
              BEGIN;
              SELECT * FROM user WHERE id = 5;           -- ① 快照读：空结果（生成 ReadView）
              -- 此时并发事务 B：INSERT INTO user(id, name) VALUES (5, 'Bob'); COMMIT;
              SELECT * FROM user WHERE id = 5;           -- ② 快照读：依然为空（复用 ReadView，没幻读）
              UPDATE user SET name = 'Hacker' WHERE id = 5; -- ③ 当前读！命中了 B 插入的 id=5 并把 trx_id 改成 A 自己！
              SELECT * FROM user WHERE id = 5;           -- ④ 快照读：竟然查出了 id=5！“幻影”现身了！
              COMMIT;
            `,
          },
          steps: [
            { title: '第 ① 步：事务 A 拍下快照', lines: [3, 4], md: '此时库里没有 `id = 5`，事务 A 创建 ReadView。' },
            { title: '第 ② 步：纯快照读挡住了幻读', lines: [5, 6], md: '即便事务 B 插入并提交了 `id = 5`，事务 A 再次普通 `SELECT` 时因复用旧 ReadView，依然看不见 `id = 5`。' },
            { title: '第 ③～④ 步：混用当前读，幻影现身！', lines: [7, 8], md: '事务 A 执行了 `UPDATE`（**当前读**），它会读最新已提交数据并成功修改了 `id = 5`，顺带把该行的隐藏列 `trx_id` 改成了 **A 自己的事务 ID**！于是第 ④ 步快照读时发现“这是我自己改的行”，`id = 5` 凭空出现在结果里！' },
          ],
        },
        {
          type: 'callout',
          style: 'tip',
          md: '**线上该用默认的 RR 还是切到 RC？** 大量互联网大厂线上会将隔离级别设为 **RC（Read Committed）**，核心原因有三：① RC 取消了间隙锁，高并发写入时 **死锁和锁阻塞概率大幅降低**；② 开启 `binlog_format = ROW` 后早已不存在早期 STATEMENT 格式下 RC 主从不一致的历史问题；③ RC 下未命中条件的扫描行在评估完后会提前释放锁（semi-consistent read）。当然若业务强依赖事务内多次快照一致（如对账/报表），则保持 RR。',
        },
      ],
      takeaways: [
        'ACID 的 InnoDB 底座：A 靠 Undo Log，D 靠 Redo Log，I 靠 MVCC + 锁，C 是三者与业务共同保障的结果。',
        '脏读（读未提交）、不可重复读（同事务两次读某行值变了）、幻读（同事务范围查询冒出/消失新行）三者递进。',
        'InnoDB 的 RR 对 **纯快照读** 靠复用 ReadView 防幻读，对 **纯当前读** 靠 Next-Key Lock 防幻读；但 **快照读 + 当前读混用** 仍可能出现幻读现象（规避方法：事务开头就用 `SELECT ... FOR UPDATE` 统一走当前读）。',
      ],
      quiz: [
        {
          q: '在 InnoDB 可重复读（RR）下，事务 A 先快照读发现没有 `id = 5`，随后事务 B 插入 `id = 5` 并提交；接着事务 A 执行 `UPDATE t SET v = 1 WHERE id = 5` 后再次快照读，结果会怎样？',
          options: [
            '再次快照读仍然查不到 `id = 5`',
            '`UPDATE` 属于当前读，会更新 B 插入的 `id = 5` 并把其 `trx_id` 改为 A，导致 A 随后的快照读能看到原本不存在的 `id = 5`（出现幻读）',
            '`UPDATE` 会报错提示行不存在',
            '事务 B 的插入会被自动回滚',
          ],
          answer: 1,
          explain: '这正是 RR 下快照读与当前读混用引发幻读的经典边界：当前读改写了该行 `trx_id = A`，打破了原 ReadView 的屏蔽。',
        },
        {
          q: '为什么许多高并发互联网业务会主动把 MySQL 隔离级别从默认 RR 改为 RC（读已提交）？（多选）',
          options: [
            'RC 取消了大部分间隙锁（Gap Lock），显著减少并发插入与更新引发的锁等待和死锁',
            '配合 `binlog_format = ROW`，RC 同样能保证主从数据完全一致',
            'RC 下 `UPDATE` 扫描到不满足条件的行会提前释放行锁，锁冲突更小',
            'RC 不需要写 Redo Log，写入速度翻倍',
          ],
          answer: [0, 1, 2],
          explain: '前三项是生产选择 RC 的核心工程考量；无论什么隔离级别，InnoDB 都必须写 Redo Log 保证持久性，D 错误。',
        },
      ],
    },

    {
      id: 'mvcc',
      title: 'MVCC 内核：版本链与 ReadView',
      group: 'tx',
      summary: '靠隐藏列、Undo Log 版本链与 ReadView 四步规则，实现普通 SELECT 零加锁的一致性快照读。',
      hook: '为什么事务 A 改完数据还没提交，事务 B 去 `SELECT` 既不被堵住、又能精准拿到改之前的值？而一个忘记提交的长事务又为什么能把整台数据库拖死？',
      difficulty: 3,
      minutes: 20,
      tags: ['MVCC', 'ReadView', 'Undo版本链', '长事务'],
      prereq: ['row-format', 'acid-isolation'],
      related: ['undo-log', 'innodb-locks', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: 'MVCC 就像 **Git 仓库的 Commit 历史**：当前最新数据行是 `HEAD`，每次修改都会把旧值封存成一条 `Undo Log` 提交记录，用 `roll_pointer` 指向父提交。每个读事务拍一张 **ReadView 视界快照**（写着“此刻有哪些分支还没合并”），顺着 Commit 链往回翻，遇到第一个已合并（可见）的历史版本直接读取，全程不用锁仓库！',
        },
        {
          type: 'mermaid',
          title: '行记录隐藏列与 Undo Log 版本链推演',
          code: `
            flowchart LR
              Cur["聚簇索引当前行<br/>balance = 200<br/>trx_id = 105 (活跃未提交)"] -->|"roll_pointer"| U1["Undo 版本 1<br/>balance = 400<br/>trx_id = 102 (快照后提交)"]
              U1 -->|"roll_pointer"| U2["Undo 版本 2<br/>balance = 500<br/>trx_id = 100 (已提交 ✓ 可见)"]
              U2 -->|"roll_pointer"| U3["Undo 版本 3<br/>balance = 800<br/>trx_id = 85"]
          `,
          caption: '假设事务 103 拍下的 ReadView：`m_ids = [101, 103, 105]`，`min_trx_id = 101`，`max_trx_id = 106`；102 已不在 `m_ids`？稍等看下面四步规则！',
        },
        {
          type: 'steps',
          title: '手把手推演：ReadView 可见性判定 4 步算法',
          md: '设当前读事务 `creator_trx_id = 103`，在它创建 ReadView 瞬间，系统里 **活跃未提交** 的读写事务列表 `m_ids = [101, 102, 103]`，则 `min_trx_id = 101`，系统下一个待分配事务 ID `max_trx_id = 104`。随后 102 提交，105 开启并修改了该行。现在 103 来读这行，拿到版本的 `trx_id` 依次比对：',
          steps: [
            { title: '规则 1：trx_id == creator_trx_id？', md: '是不是 **我自己改的**？若是 → **直接可见**！' },
            { title: '规则 2：trx_id < min_trx_id (101)？', md: '说明修改该版本的事务在我拍快照前 **早就全部提交** 了 → **直接可见**！（例如 `trx_id = 100 < 101` 命中可见！）' },
            { title: '规则 3：trx_id >= max_trx_id (104)？', md: '说明该事务在我拍快照 **之后** 才开启 → **不可见**！（例如当前行 `trx_id = 105 >= 104` 被跳过，顺着 `roll_pointer` 往下找）' },
            { title: '规则 4：min_trx_id ≤ trx_id < max_trx_id？', md: '检查 `trx_id` 是否在活跃列表 `m_ids = [101, 102, 103]` 中：**在列表里** 说明我拍快照时它还没提交 → **不可见**（`trx_id = 102` 虽然后来提交了，但在我拍快照那一刻它未提交，跳过！）；**不在列表里** 说明拍快照前它已提交 → **可见**！' },
          ],
        },
        {
          type: 'details',
          summary: '内核进阶：二级索引上没有 trx_id 和 roll_pointer，覆盖索引怎么实现 MVCC？',
          md: `
            一个非常容易被问倒的内核细节：InnoDB 只有 **聚簇索引** 的行记录里存了 \`trx_id\` 和 \`roll_pointer\`，二级索引叶子页里为了省空间根本没有这两列！那覆盖索引查询 \`SELECT id, name FROM user WHERE name = 'Alice'\` 怎么判断可见性？

            秘密藏在二级索引页的 **Page Header** 里的一个 8 字节字段：**\`PAGE_MAX_TRX_ID\`**（记录最近修改过这个二级索引页的最大事务 ID）！
            - 如果 \`PAGE_MAX_TRX_ID < ReadView.min_trx_id\`：说明 **整页所有记录** 在我拍快照前早就提交完毕，**无需回表**，直接走覆盖索引返回！
            - 如果 \`PAGE_MAX_TRX_ID >= ReadView.min_trx_id\`：说明这页里可能有“我不可见”的并发修改，此时哪怕原本满足覆盖索引，InnoDB 也 **必须回表去聚簇索引** 检查真实的 \`trx_id\` 与 Undo 版本链！
          `,
        },
        {
          type: 'callout',
          style: 'danger',
          md: '**长事务是 MVCC 下的头号核弹！** 只要有一个 `BEGIN` 后忘提交（哪怕只执行了一条 `SELECT`）的事务一直挂着，它手里的旧 ReadView 就会像钉子户一样卡住整个系统的 [[undo-log|Purge 清理线程]]，导致它之后产生的所有 Undo Log 版本链全部无法回收——结果：**Undo 表空间疯狂暴涨、所有并发查询遍历超长版本链 CPU 飙升、最终磁盘打满！** 务必监控 `information_schema.innodb_trx` 里耗时超 60 秒的事务。',
        },
      ],
      takeaways: [
        'MVCC 由 **聚簇索引隐藏列（`trx_id` / `roll_pointer`）+ Undo Log 版本链 + ReadView** 构成，只服务于普通 `SELECT`（快照读）。',
        'RC 与 RR 的唯一 MVCC 差异在于 **ReadView 创建时机**：RC 每次快照读新建，RR 整个事务复用首次快照读的 ReadView（注意 `BEGIN` 本身不建 ReadView，第一次快照读才建，除非用 `START TRANSACTION WITH CONSISTENT SNAPSHOT`）。',
        '二级索引靠页头 `PAGE_MAX_TRX_ID` 做快速 MVCC 判定，命中不了再回表；线上严防长事务拖垮 Undo 清理与查询性能。',
      ],
      quiz: [
        {
          q: '在 InnoDB 默认的可重复读（RR）下，执行 `BEGIN;` 后停了 10 秒才执行第一条 `SELECT`，ReadView 是在什么时候创建的？',
          options: [
            '执行 `BEGIN;` 的瞬间',
            '执行第一条普通 `SELECT` 语句的瞬间（注：只有 `START TRANSACTION WITH CONSISTENT SNAPSHOT` 才会在开启瞬间立即建 ReadView）',
            '执行 `COMMIT;` 的瞬间',
            '每次 `SELECT` 都会重新创建',
          ],
          answer: 1,
          explain: '`BEGIN` / `START TRANSACTION` 并不是事务快照的起点，RR 是在执行到 **第一条操作 InnoDB 表的语句（快照读）** 时才真正分配 ReadView 的。',
        },
        {
          q: '事务 200 的 ReadView 为 `m_ids = [195, 198, 200]`，`min_trx_id = 195`，`max_trx_id = 202`。当它读取某行版本链时，下面哪个 `trx_id` 的版本对事务 200 是 **可见** 的？（多选）',
          options: [
            '`trx_id = 190`',
            '`trx_id = 197`（不在 `m_ids` 中）',
            '`trx_id = 198`（在 `m_ids` 中，但读取时已提交）',
            '`trx_id = 200`（事务 200 自己修改的）',
          ],
          answer: [0, 1, 3],
          explain: '`190 < min_trx_id` 可见；`197` 在 `[195, 202)` 区间且不在活跃列表 `m_ids` 里说明拍快照前已提交，可见；`200 == creator_trx_id` 自己改的可见；`198` 在 `m_ids` 里，拍快照时尚未提交，不可见！',
        },
        {
          q: '由于二级索引页里没有存 `trx_id`，因此任何走二级索引的覆盖索引查询都无法使用 MVCC，必须每次全部回表校验。',
          answer: false,
          explain: '二级索引页头存了 `PAGE_MAX_TRX_ID`；只要该值小于当前 ReadView 的 `min_trx_id`，就证明整页记录全部可见，无需回表！只有页近期被修改过才会回表核验。',
        },
      ],
    },

    {
      id: 'innodb-locks',
      title: 'InnoDB 加锁机制与经典加锁规则',
      group: 'tx',
      summary: '理清全局锁、MDL、表锁与行级锁（Record / Gap / Next-Key），彻底掌握 RR 级别精准加锁推演。',
      hook: '为什么一条 `UPDATE ... WHERE age = 20` 锁住了好多跟 20 毫不相干的插入？为什么一个小小的 `ALTER TABLE` 竟然能把整库所有 `SELECT` 全部卡死？',
      difficulty: 3,
      minutes: 25,
      tags: ['Record Lock', 'Gap Lock', 'Next-Key Lock', 'MDL锁', '加锁规则'],
      prereq: ['bplus-tree', 'mvcc'],
      related: ['deadlock-troubleshoot', 'online-ddl', 'acid-isolation'],
      blocks: [
        {
          type: 'layers',
          title: 'MySQL 锁体系分层（从大粒度到行级精细控制）',
          arrow: '↓',
          layers: [
            {
              name: '全局锁 (Server 层)',
              color: '#ef4444',
              items: ['FTWRL (Flush Tables With Read Lock)：整库只读，InnoDB 逻辑备份应改用 mysqldump --single-transaction（靠 MVCC 零锁库）'],
            },
            {
              name: '表级锁与元数据锁 (Server 层)',
              color: '#f59e0b',
              items: [
                { label: 'MDL 元数据锁', node: 'online-ddl', desc: 'DML 自动加 MDL 读锁，DDL 自动加 MDL 写锁；读读兼容、读写互斥' },
                { label: '表锁 / 意向锁 (IS / IX)', desc: 'InnoDB 自动加意向锁，让表锁不用逐行扫描就能秒判表内有没有行锁' },
              ],
            },
            {
              name: '行级锁 (InnoDB · 加在索引记录上)',
              color: '#10b981',
              items: ['Record Lock (记录锁)', 'Gap Lock (间隙锁，开区间)', 'Next-Key Lock (临键锁，左开右闭)', 'Insert Intention Lock (插入意向锁)'],
            },
          ],
        },
        {
          type: 'callout',
          style: 'danger',
          md: '**线上最高发 P0 锁库陷阱：MDL 写锁排队雪崩！** 假设会话 1 开启长事务查了表 `t`（持有 MDL 读锁未提交）→ 会话 2 执行 `ALTER TABLE t ...` 申请 **MDL 写锁** 被堵住 → **从此刻起，后面所有新的普通 `SELECT / UPDATE` 申请 MDL 读锁都会排在会话 2 的写锁后面全部阻塞！** 短短几秒钟应用连接池就会被全部耗尽！',
        },
        {
          type: 'section',
          title: 'InnoDB 行级锁四大金刚与兼容性',
          md: '牢记第一铁律：**InnoDB 的行锁是加在索引项上的，不是直接加在“行”上的！** 如果 `UPDATE / DELETE` 的 `WHERE` 条件没走任何索引，InnoDB 会扫描聚簇索引，在 RR 下把 **所有记录和所有间隙全锁死**（等价锁整张表）。',
        },
        {
          type: 'cards',
          title: '四种行级锁核心语义（RR 级别）',
          cols: 2,
          items: [
            { icon: '🔒', title: 'Record Lock（记录锁）', md: '仅锁住某条具体的索引记录本身，支持 S 锁（共享）与 X 锁（排他）。' },
            { icon: '↔️', title: 'Gap Lock（间隙锁）', md: '锁住两条索引记录 **之间的开区间 `(a, b)`**，不锁记录本身。**间隙锁之间互不冲突！** 它的唯一目的是阻止其他事务往缝隙里 `INSERT` 新行。' },
            { icon: '🔐', title: 'Next-Key Lock（临键锁）', md: '`Record Lock + Gap Lock`，锁住 **左开右闭区间 `(a, b]`**，是 InnoDB 在 RR 级别下的 **默认基本加锁单位**。' },
            { icon: '➕', title: 'Insert Intention Lock（插入意向锁）', md: '`INSERT` 插入前先申请的特殊间隙锁：多个事务往同一间隙插入不同主键值时互不阻塞，但 **会被已有的 Gap Lock 阻塞**（这是并发插入死锁的常见导火索）。' },
          ],
        },
        {
          type: 'table',
          title: '🔥 MySQL 8.0 RR 级别加锁经典推演表（假设表内现有索引值：5, 10, 15, 20）',
          headers: ['查询场景（当前读 FOR UPDATE / UPDATE）', '实际加锁范围', '背后遵循的优化规则'],
          rows: [
            ['唯一索引等值命中：`WHERE id = 10`', '仅对 `id = 10` 加 **Record Lock**', '唯一索引等值命中时，Next-Key Lock `(5, 10]` **退化为记录锁**'],
            ['唯一索引等值未命中：`WHERE id = 12`', '锁住 **Gap Lock `(10, 15)`**', '访问到第一条不满足条件的 `15`，Next-Key Lock `(10, 15]` **退化为间隙锁 `(10, 15)`**'],
            ['普通二级索引等值命中：`WHERE c = 10`', '二级索引加 `(5, 10]` 临键锁 + `(10, 15)` 间隙锁；回表对聚簇索引 `id` 加 **Record Lock**', '普通索引可能存在多条 `c=10`，必须向右扫描直到第一个不满足的 `15`，并退化为 `(10, 15)` 间隙锁（注意：若为 `LOCK IN SHARE MODE` 且命中覆盖索引，不会锁聚簇索引！）'],
            ['唯一索引范围查询：`WHERE id >= 10 AND id < 15`', '在 MySQL 8.0.18+：`id=10` 退化为记录锁，加 `(10, 15)` 间隙锁（早期版本会锁到 `15` 的 Next-Key）', '8.0 持续收窄了不必要的锁边界，但在 `<=` 时仍会向右扫到第一个不满足的值'],
            ['无索引列更新：`WHERE unindexed_col = 10`', '聚簇索引 **全表所有记录与全部间隙** 均加 Next-Key Lock！', 'RR 下无法走索引时只能全扫聚簇索引加锁（RC 下不满足条件的记录会提前解锁）'],
          ],
        },
        {
          type: 'details',
          summary: '记住“两原则、两优化”：自己也能推演任意 RR 加锁范围',
          md: `
            林晓斌《MySQL 实战 45 讲》总结并适配 MySQL 8.0 的通用心法：
            1. **原则 1**：加锁的基本单位是 **Next-Key Lock**（左开右闭区间 \`(前一个值, 当前值]\`）；
            2. **原则 2**：查找过程中 **访问到的对象** 才会加锁（所以走覆盖索引且用 \`FOR SHARE\` 时不回表，聚簇索引就不会加锁！但 \`FOR UPDATE\` 会认为你马上要改行，依然会给聚簇索引加锁）；
            3. **优化 1**：**唯一索引等值查询**，命中的行退化为 **Record Lock**；
            4. **优化 2**：等值查询向右遍历，遇到 **最后一个不满足等值条件** 的记录时，Next-Key Lock 退化为 **Gap Lock**。
            *(注：不同 MySQL 8.0 小版本对范围查询边界略有收窄，线上分析复杂锁冲突时，直接用 \`SELECT * FROM performance_schema.data_locks\` 实测是最可靠的黄金标准！)*
          `,
        },
      ],
      takeaways: [
        'InnoDB 行锁加在 **索引记录** 上；无索引条件更新在 RR 下会退化为全表加锁，线上严禁无索引 `UPDATE / DELETE`。',
        'RR 级别默认加 **Next-Key Lock**，唯一索引等值命中退化为记录锁、未命中退化为间隙锁；**Gap Lock 之间不互斥，只互斥插入意向锁**。',
        '注意 Server 层的 **MDL 锁**：长事务 + DDL 会引发读写全阻塞雪崩，务必管控长事务并使用安全变更策略。',
      ],
      quiz: [
        {
          q: '在 InnoDB 默认的 RR 隔离级别下，表 `t(id PK)` 现有数据 `id = 5, 10, 15`。事务 A 执行 `SELECT * FROM t WHERE id = 12 FOR UPDATE`（未命中任何行），此时事务 B 执行哪条语句会被阻塞？',
          options: [
            '`UPDATE t SET v = 1 WHERE id = 10`',
            '`UPDATE t SET v = 1 WHERE id = 15`',
            '`INSERT INTO t(id, v) VALUES (13, 1)`',
            '`SELECT * FROM t WHERE id = 12 FOR UPDATE`（另一个事务也加同样的间隙锁）',
          ],
          answer: 2,
          explain: '唯一索引等值未命中 `12`，退化为 **Gap Lock `(10, 15)`**（开区间，不锁 10 也不锁 15！）。Gap Lock 之间互相兼容（所以 D 不阻塞），只阻塞往 `(10, 15)` 里插入新行（C 的 `INSERT 13` 申请插入意向锁被挡住）。',
        },
        {
          q: '为什么线上千万不能在存在未提交长事务的表上直接执行 `ALTER TABLE`？',
          options: [
            '`ALTER TABLE` 会删掉 Undo Log',
            '长事务持有该表的 MDL 读锁，`ALTER TABLE` 申请 MDL 写锁被阻塞并排在队列中，导致之后所有新来的普通 `SELECT / UPDATE` 全部堵在 MDL 写锁后面拖垮整库',
            '`ALTER TABLE` 会关闭 Buffer Pool',
            'InnoDB 不支持修改有数据的表',
          ],
          answer: 1,
          explain: 'MDL 锁队列机制是先来先服务且读写互斥；写锁一旦卡住，后面所有的读写请求全被挡在门外，瞬间打爆应用连接池。',
        },
        {
          q: '在 `REPEATABLE READ` 下，两个并发事务同时对同一个不存在的主键区间执行 `SELECT ... WHERE id = 12 FOR UPDATE`，彼此都会成功拿到 Gap Lock `(10, 15)` 而不会互相阻塞。',
          answer: true,
          explain: 'Gap Lock 的语义是“保护间隙不被插入”，两个事务同时宣告“别往这里插数据”并不矛盾，因此 Gap Lock 之间完全兼容——也正因如此，一旦双方随后都尝试往这个间隙 `INSERT`，就会立刻酿成经典死锁！',
        },
      ],
    },

    {
      id: 'deadlock-troubleshoot',
      title: '锁等待、死锁成因与线上排查',
      group: 'tx',
      summary: '解剖三类高频 MySQL 死锁场景，实战读懂 INNODB STATUS 与 MySQL 8.0 data_locks 诊断视图。',
      hook: '为什么单条 `INSERT INTO ... ON DUPLICATE KEY UPDATE` 或者两句只改同一张表的普通 `UPDATE`，在高并发下居然也会频频报 `Deadlock found when trying to get lock`？',
      difficulty: 3,
      minutes: 22,
      tags: ['死锁', 'INNODB STATUS', 'data_locks', '排障实战'],
      prereq: ['innodb-locks'],
      related: ['ops-troubleshooting', 'mvcc'],
      blocks: [
        {
          type: 'tabs',
          title: '生产最高频的 3 类 MySQL 死锁现场还原',
          tabs: [
            {
              label: '场景 1：不同顺序更新多行（最经典）',
              blocks: [
                {
                  type: 'mermaid',
                  code: `
                    sequenceDiagram
                      participant T1 as 事务 A (给 1→2 转账)
                      participant T2 as 事务 B (给 2→1 转账)
                      T1->>T1: UPDATE acc SET bal=bal-10 WHERE id=1 (持 X 锁 id=1)
                      T2->>T2: UPDATE acc SET bal=bal-10 WHERE id=2 (持 X 锁 id=2)
                      T1-->>T2: UPDATE ... WHERE id=2 (等 B 放 id=2)
                      T2-->>T1: UPDATE ... WHERE id=1 (等 A 放 id=1 -> 成环死锁!)
                      Note over T1,T2: 死锁检测立刻介入，回滚 Undo 量较小的事务
                  `,
                },
                { type: 'callout', style: 'tip', md: '**根治方案**：多行更新在应用层按 **主键升序排序** 后依次更新（如都先锁 `min(id1, id2)` 再锁 `max(id1, id2)`），彻底打破循环等待！' },
              ],
            },
            {
              label: '场景 2：间隙锁 + 插入意向锁（最隐蔽！）',
              blocks: [
                {
                  type: 'mermaid',
                  code: `
                    sequenceDiagram
                      participant T1 as 事务 A
                      participant T2 as 事务 B
                      T1->>T1: SELECT ... WHERE id=12 FOR UPDATE (持 Gap (10,15))
                      T2->>T2: SELECT ... WHERE id=12 FOR UPDATE (也拿到 Gap (10,15)!)
                      T1-->>T2: INSERT id=12 (申请插入意向锁，被 B 的 Gap 挡住!)
                      T2-->>T1: INSERT id=12 (申请插入意向锁，被 A 的 Gap 挡住 -> 死锁!)
                  `,
                },
                { type: 'callout', style: 'warn', md: '业务常见“先查后插”或并发 `DELETE` 不存在的行再 `INSERT` 极易踩中此坑！解决：① 隔离级别改 **RC** 消除间隙锁；② 用唯一约束直接 `INSERT` 捕获冲突重试，避免先 `FOR UPDATE` 锁空隙。' },
              ],
            },
            {
              label: '场景 3：二级索引与聚簇索引交叉加锁',
              md: `
                - 事务 A 通过 **二级索引 \`idx_name\`** 更新某行：先锁 \`idx_name\`，再回表锁 **聚簇索引 \`id = 42\`**；
                - 同时事务 B 直接通过 **主键 \`id = 42\`** 更新并修改了 \`name\` 列：先锁 **聚簇索引 \`id = 42\`**，再更新并锁 **二级索引 \`idx_name\`**；
                - 加锁路径恰好相反（\`二级 → 主键\` vs \`主键 → 二级\`），高并发下立刻交叉死锁！
              `,
            },
          ],
        },
        {
          type: 'code',
          lang: 'sql',
          title: 'MySQL 8.0 线上实时抓锁等待与历史死锁的三条必背 SQL',
          code: `
            -- 1. 查看最近一次死锁的完整现场（重点看 LATEST DETECTED DEADLOCK 段落）
            SHOW ENGINE INNODB STATUS\\G

            -- 2. MySQL 8.0 实时查看“谁堵了谁”（替代 5.7 已废弃的 information_schema.innodb_lock_waits）
            SELECT
              r.trx_id AS waiting_trx_id, r.trx_mysql_thread_id AS waiting_tid,
              r.trx_query AS waiting_query,
              b.trx_id AS blocking_trx_id, b.trx_mysql_thread_id AS blocking_tid,
              b.trx_query AS blocking_query
            FROM performance_schema.data_lock_waits w
            JOIN information_schema.innodb_trx b ON b.trx_id = w.blocking_engine_transaction_id
            JOIN information_schema.innodb_trx r ON r.trx_id = w.requesting_engine_transaction_id;

            -- 3. 查看当前精确持有的每一把锁（LOCK_TYPE / LOCK_MODE / LOCK_DATA 一目了然！）
            SELECT ENGINE_TRANSACTION_ID, OBJECT_NAME, INDEX_NAME, LOCK_TYPE, LOCK_MODE, LOCK_STATUS, LOCK_DATA
            FROM performance_schema.data_locks;
          `,
          highlight: [2, 10, 15],
          notes: [
            { line: 2, text: '开启 `innodb_print_all_deadlocks = ON` 可把每次死锁都落到错误日志里，避免只保留最后一次。' },
            { line: 10, text: '注意 `blocking_query` 经常是 `NULL`（因为阻塞源事务执行完前一条 SQL 正在发呆/做 RPC 没提交），需拿 `blocking_tid` 去 `performance_schema.events_statements_history` 查它之前跑过什么！' },
            { line: 15, text: '`LOCK_MODE` 会清晰标注 `X,REC_NOT_GAP`（记录锁）、`X,GAP`（间隙锁）、`X`（临键锁）或 `X,GAP,INSERT_INTENTION`（插入意向锁）。' },
          ],
        },
        {
          type: 'compare',
          title: '应对死锁的两套内置机制怎么配？',
          items: [
            {
              title: '主动死锁检测（默认 ON）',
              tag: 'innodb_deadlock_detect = ON',
              pros: ['毫秒级发现等待图成环并立刻回滚代价较小一方，不白白干等'],
              cons: ['当几百上千个线程同时争抢 **同一热点行** 时，每个新线程都要遍历等待图，复杂度 O(N²)，会把 CPU 直接打满！'],
              verdict: '普通业务保持开启；秒杀/扣减极热单行场景可评估在中间件排队或拆分为多子行（分段库存）',
            },
            {
              title: '锁等待超时（兜底）',
              tag: 'innodb_lock_wait_timeout = 50s',
              pros: ['零额外 CPU 检测开销'],
              cons: ['默认 50 秒对在线业务太长了，等 50 秒早把上游线程池拖垮了'],
              verdict: '在线 OLTP 建议调小至 **5 ～ 15 秒**，让慢锁快速失败并由业务决定是否重试',
            },
          ],
        },
      ],
      takeaways: [
        '高并发下三类死锁最常见：**多行更新顺序不一致**、**Gap Lock 兼容后并发插入意向锁冲突**、**主键与二级索引交叉加锁**。',
        'MySQL 8.0 查实时锁详情与阻塞链请用 `performance_schema.data_locks` 和 `data_lock_waits`，并建议线上开启 `innodb_print_all_deadlocks = ON`。',
        '防死锁与防锁堆积四原则：**① 事务尽量短小（严禁事务内调外部 RPC）**；**② 统一多行加锁顺序**；**③ 精准走索引**；**④ 评估使用 RC 级别减少间隙锁**。',
      ],
      quiz: [
        {
          q: '通过 `performance_schema.data_lock_waits` 查到某事务正在阻塞几十个请求，但发现它在 `innodb_trx` 里的 `trx_query` 字段却是 `NULL`，原因通常是？',
          options: [
            'MySQL 监控出了 Bug',
            '该阻塞事务已经执行完加锁的 SQL 并处于空闲等待客户端发下一条语句（例如业务代码在事务里发起了耗时的外部 HTTP/RPC 调用或忘了提交）',
            '该事务已经被回滚了',
            '该事务正在执行全表扫描',
          ],
          answer: 1,
          explain: '`trx_query` 只显示此刻 **正在执行中** 的 SQL；如果事务执行完 `UPDATE` 后拿着锁在等业务侧调外部接口或发呆，它的 `trx_query` 就是 `NULL`，但锁依然死死攥在手里直到 `COMMIT` 或 `ROLLBACK`！',
        },
        {
          q: '大促秒杀场景下，1000 个并发请求同时 `UPDATE stock SET num = num - 1 WHERE sku_id = 1` 更新同一行，结果 QPS 暴跌且 CPU 飙升到 100%，最可能触碰了哪项 InnoDB 机制瓶颈？',
          options: [
            'Buffer Pool 冷热 LRU 失效',
            '每个新来的线程都触发 **死锁检测** 遍历几百个等待线程的等待图，造成 O(N²) CPU 消耗',
            'Binlog 写盘太慢',
            'B+ 树发生了页分裂',
          ],
          answer: 1,
          explain: '热点行并发冲突时，大量线程在等待同一把行锁，主动死锁检测的图遍历开销呈平方级暴增吃满 CPU；根本解法是应用层队列化/Redis 预扣减，或把一条库存行拆成多条子行分散热点。',
        },
        {
          q: '当 InnoDB 检测到死锁时，通常会优先选择回滚 **产生 Undo Log 较少（修改行数较少、回滚代价更小）** 的那个事务。',
          answer: true,
          explain: 'InnoDB 比较成环事务的权重（主要看事务持锁数和产生的 Undo 数量），挑回滚代价最小的牺牲品回滚，让大事务尽量继续完成。',
        },
      ],
    },

    /* ==================== GROUP 5: 日志系统与崩溃恢复 ==================== */
    {
      id: 'redo-log',
      title: 'Redo Log、WAL 与刷盘策略',
      group: 'log',
      summary: 'InnoDB 靠顺序写的物理重做日志实现 WAL，把昂贵的随机写页转化为极速顺序写日志。',
      hook: '为什么 `COMMIT` 时不直接把改完的数据页写进 `.ibd` 文件，偏要绕个弯先写一份 Redo Log？`innodb_flush_log_at_trx_commit` 设 0、1、2 到底差在哪？',
      difficulty: 3,
      minutes: 20,
      tags: ['Redo Log', 'WAL', 'LSN', '刷盘策略', 'Group Commit'],
      prereq: ['buffer-pool', 'acid-isolation'],
      related: ['flush-doublewrite', 'undo-log', 'binlog-2pc', 'crash-recovery'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '想象一家生意火爆的 **小酒馆掌柜**：客人每次赊账，如果掌柜都要翻出厚重的总账本（`.ibd`）找到对应姓氏那一页涂改（**随机磁盘 I/O**），排队能排到街口。聪明的掌柜只在手边粉板/流水本（**Redo Log**）末尾飞快记一笔“张三 +20 元”（**顺序追加写**），打烊空闲时再慢慢把流水誊抄进总账（**异步刷脏页**）——这就是数据库界最核心的 **WAL（Write-Ahead Logging，预写日志）** 思想！',
        },
        {
          type: 'mermaid',
          title: 'Redo Log 循环写机制（write pos 追赶 checkpoint）',
          code: `
            flowchart LR
              Buf["Redo Log Buffer<br/>(内存环形缓冲, 默认 16MB)"] -->|"write() 写内核缓冲"| OS["OS Page Cache<br/>(文件系统缓存)"]
              OS -->|"fsync() 真正落盘"| Disk["Redo Log 磁盘文件<br/>(8.0.30+ #innodb_redo 动态管理)"]
              subgraph Ring["循环写概念视图 (按 LSN 推进)"]
                CP["checkpoint 位置<br/>(此之前的脏页均已安全落盘 .ibd)"] -->|"可安全擦除复用的空闲区"| WP["write pos 位置<br/>(当前最新写入的 LSN)"]
                WP -->|"待刷脏页对应的有效 Redo"| CP
              end
              Disk --- Ring
          `,
          caption: '若 `write pos` 追上 `checkpoint` 说明 Redo 写满，数据库必须暂停所有更新，强制触发 [[flush-doublewrite|刷脏推进 checkpoint]]',
        },
        {
          type: 'table',
          title: '生死抉择：innodb_flush_log_at_trx_commit 三档刷盘策略',
          headers: ['取值', '事务 COMMIT 时做什么', '性能表现', '故障丢数据风险'],
          rows: [
            ['**1（默认 / 金融必选）**', '每次 `COMMIT` 必须 `write` 到 OS 缓存 **并立刻 `fsync` 刷盘**', '最稳，靠 **组提交（Group Commit）** 合并并发事务的 fsync 依然能跑高 TPS', '**零丢失**！无论 MySQL 崩溃还是服务器断电都 100% 不丢已提交事务'],
            ['**2（折中）**', '每次 `COMMIT` 只 `write` 到 **OS Page Cache**，由后台线程每秒 `fsync` 一次', '写入极快，比 1 少大量磁盘 sync', '`mysqld` 进程崩溃 **不丢**；但 **整机断电/内核崩** 最多丢 1 秒数据'],
            ['**0（高性能高危）**', '提交只留在 **Redo Log Buffer 内存**，后台线程每秒统一 `write + fsync`', '最快', '只要 `mysqld` 进程崩溃或断电，最多丢 1 秒已提交数据（仅适合可重算日志/缓存类业务）'],
          ],
        },
        {
          type: 'details',
          summary: '内核细节：LSN、MTR 与 MySQL 8.0.30+ 动态 Redo 容量',
          md: `
            - **生理日志（Physiological Logging）**：Redo Log 既不是纯 SQL 逻辑语句，也不是整页 16KB 拷贝，而是记录“**在表空间 X 的第 Y 页偏移 Z 处写入了字节值 V**”，体积小且恢复极快，并且天然具备 **幂等性**（按 LSN 跳过已高于日志 LSN 的页）。
            - **MTR（Mini-Transaction）**：底层修改一个 B+ 树可能同时改数据页、父节点页、Undo 页，InnoDB 用一个原子性的 MTR 包住这组页修改，保证恢复时要么这组低层页操作全重放、要么全不重放。
            - **LSN（Log Sequence Number）**：全局单调递增的 64 位字节偏移量，把 **Redo Log、Buffer Pool 脏页、数据页页头、Checkpoint** 全部串在一条统一时间轴上。
            - **MySQL 8.0.30+ 新参数**：告别老版本静态重启生效的 \`innodb_log_file_size\` / \`innodb_log_files_in_group\`，统一改为可 **在线动态调整** 的 \`innodb_redo_log_capacity\`（例如生产常设 4GB ～ 16GB，太小会频繁触发刷脏抖动，太大则崩溃恢复变慢）。
          `,
        },
        {
          type: 'callout',
          style: 'tip',
          md: '**组提交（Group Commit）的魔力**：设 `innodb_flush_log_at_trx_commit = 1` 并不意味着 1000 个并发事务就要做 1000 次磁盘 `fsync`！InnoDB 会把同一微秒窗口内到达提交阶段的多个事务 **攒成一组，只执行一次批量 `fsync`** 全部刷盘，把磁盘 IOPS 摊薄几十倍！',
        },
      ],
      takeaways: [
        'Redo Log 是 InnoDB 特有的 **物理循环写日志**，通过 WAL 把随机写数据页变成顺序写日志，是事务 **持久性（D）** 的核心基石。',
        '生产核心业务务必保持 `innodb_flush_log_at_trx_commit = 1`；高并发下依靠 **Group Commit（组提交）** 兼顾零丢失与高吞吐。',
        'Redo Log 容量（8.0.30+ `innodb_redo_log_capacity`）要与写流量匹配：过小会频繁撞上 checkpoint 导致线上卡顿，过大则会拉长断电重启的恢复时间。',
      ],
      quiz: [
        {
          q: '当 `innodb_flush_log_at_trx_commit = 2` 时，以下哪种故障场景下 **不会** 丢失已提交的事务？',
          options: [
            '机房突然断电，服务器硬关机',
            '操作系统 Linux 内核发生 Panic 宕机',
            '仅仅是 `mysqld` 进程异常崩溃（OOM 被杀或段错误），但操作系统依然正常运行',
            '磁盘彻底物理损毁',
          ],
          answer: 2,
          explain: '设为 `2` 时，提交的 Redo Log 已经通过 `write()` 交给了操作系统的 Page Cache；只要 OS 没崩没断电，即使 `mysqld` 进程挂了，OS 仍会把缓存刷进磁盘，数据不会丢失。',
        },
        {
          q: '为什么说 Redo Log 无法单独用来做全量归档或主从数据同步？',
          options: [
            'Redo Log 是加密的，从库读不懂',
            'Redo Log 固定大小、**循环覆写**，刷完脏页推进 checkpoint 后旧日志会被覆盖，无法长期保留全量历史变更，且它是 InnoDB 专属物理页日志',
            'Redo Log 只记录 `DELETE` 不记录 `INSERT`',
            'Redo Log 存放在内存里不落盘',
          ],
          answer: 1,
          explain: 'Redo Log 天生是固定容量的循环写缓冲，专职近期的崩溃恢复；长期归档、按时间点恢复（PITR）和跨引擎主从复制必须依靠 Server 层追加写的 [[binlog-2pc|Binlog]]。',
        },
        {
          q: '为了极大减少线上刷脏抖动，可以把 `innodb_redo_log_capacity` 无限调大（如 200GB），没有任何副作用。',
          answer: false,
          explain: 'Redo Log 设得过大意味着崩溃时可能积累了海量未刷盘脏页，一旦意外宕机，MySQL 重启前滚恢复可能需要耗时数十分钟甚至更久，严重影响 RTO（恢复时间目标）。一般按高峰期 30～60 分钟写入量规划（常见 4GB～16GB）。',
        },
      ],
    },

    {
      id: 'undo-log',
      title: 'Undo Log、回滚段与 Purge 机制',
      group: 'log',
      summary: 'Undo Log 是记录数据反向操作的逻辑日志，同时支撑事务回滚与 MVCC，靠后台 Purge 线程异步清理。',
      hook: '为什么一条 `DELETE` 提交后磁盘空间没变小？为什么明明业务量没涨，`History list length` 飙到几百万后整个 MySQL 越跑越慢？',
      difficulty: 3,
      minutes: 18,
      tags: ['Undo Log', '回滚段', 'Purge线程', 'History List'],
      prereq: ['mvcc', 'redo-log'],
      related: ['crash-recovery', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'cards',
          title: 'Undo Log 的两大核心职责',
          cols: 2,
          items: [
            { icon: '↩️', title: '1. 保障原子性（ROLLBACK）', md: '逻辑记录每次修改的 **反向操作**：`INSERT` 记一条对应主键的 `DELETE`；`DELETE` 记一条 `INSERT`；`UPDATE` 记改前的旧列值。回滚或崩溃恢复时按逆序执行即可复原。' },
            { icon: '🎞️', title: '2. 支撑多版本并发读（MVCC）', md: '每条修改不直接毁掉旧值，而是将旧版本存入 Undo 页并由行记录的 `roll_pointer` 串成版本链，供 [[mvcc|ReadView 快照读]] 回溯历史版本。' },
          ],
        },
        {
          type: 'compare',
          title: 'INSERT Undo vs UPDATE/DELETE Undo（清理时机大不同！）',
          items: [
            {
              title: 'INSERT Undo Log',
              tag: '提交即释放',
              md: '新插入的行在提交前对其他并发事务本来就不可见，提交后也不存在“更早的历史版本”。',
              pros: ['事务一旦 `COMMIT`，对应的 INSERT Undo 立刻就可以直接丢弃回收，无需等 Purge！'],
              verdict: '不会拖累 MVCC 版本链',
            },
            {
              title: 'UPDATE / DELETE Undo Log',
              tag: '必须等 Purge 清理',
              md: '修改或删除旧行后，可能还有更早开启的事务手持旧 ReadView 需要读取修改前的历史快照。',
              cons: ['事务提交后 **不能立刻删除**，必须挂入 **History List**，等待后台 **Purge 线程** 确认全局没有任何 ReadView 比它更老后，才能彻底物理清理旧版本和被 `delete_mask` 标记的行！'],
              verdict: '长事务 + 高频更新 = History List 爆炸！',
            },
          ],
        },
        {
          type: 'mermaid',
          title: '一条记录被 DELETE 后的完整回收生命周期',
          code: `
            flowchart LR
              Del["① 事务执行 DELETE"] --> Mark["② 行记录仅打上 delete_mask=1<br/>同时写 DELETE Undo Log"]
              Mark --> Commit["③ 事务 COMMIT<br/>Undo 移入 History List"]
              Commit --> Check{"④ 后台 Purge 线程检查：<br/>还有更老的活跃 ReadView 吗？"}
              Check -->|"有（被长事务卡住！）"| Wait["滞留堆积！<br/>History List 飙升 / Undo 膨胀"]
              Check -->|"没有（全局已不可见）"| Clean["⑤ 物理删除行记录与二级索引项<br/>回收 Undo 页供复用"]
          `,
        },
        {
          type: 'callout',
          style: 'question',
          label: '灵魂拷问：Undo Log 本身需要写 Redo Log 吗？',
          md: '**需要！而且必须先写！** 因为 Undo Log 也是存在 InnoDB 的 **Undo 数据页（16KB）** 里、先在 Buffer Pool 内存中修改的。如果事务修改数据并写了内存里的 Undo 页，此时系统突然断电，重启后若 Undo 页丢失了，InnoDB 就没法把那个未提交事务改了一半的脏页回滚回去！所以对 Undo 页的修改同样会记录到 [[redo-log|Redo Log]] 中受 WAL 保护。',
        },
        {
          type: 'details',
          summary: '运维实战：MySQL 8.0 Undo 表空间自动收缩与 History List 监控',
          md: `
            - **独立 Undo 表空间（8.0 默认）**：MySQL 8.0 默认创建 2 个独立的 Undo 表空间（\`undo_001\`、\`undo_002\`），彻底脱离 \`ibdata1\`，并且默认开启 **\`innodb_undo_log_truncate = ON\`**——当单个 Undo 文件超过 \`innodb_max_undo_log_size\`（默认 1GB）且里面没有活跃事务时，后台自动在线截断收缩，彻底告别早期 \`ibdata1\` 无限膨胀无法回收的噩梦！
            - **必盯监控指标**：在 \`SHOW ENGINE INNODB STATUS\` 的 \`TRANSACTIONS\` 段查看 **\`History list length\`**：
              - 正常值：几百到几万；
              - 飙升到几十万、上百万：99% 是存在 **长时间未提交的事务**（或未关闭游标的只读查询、\`mysqldump --single-transaction\` 跑太久）卡住了 Purge！立刻查 \`SELECT * FROM information_schema.innodb_trx ORDER BY trx_started\\G\` 定位并视情况 Kill 源头会话。
          `,
        },
      ],
      takeaways: [
        'Undo Log 是逻辑日志，身兼 **事务回滚（A）** 与 **MVCC 历史版本链** 双重职责，且其本身作为 Undo 页也受 Redo Log 保护。',
        '`INSERT Undo` 提交即丢；`UPDATE / DELETE Undo` 提交后进入 History List，由后台 **Purge 线程** 在无老 ReadView 引用时真正物理清理。',
        '线上严密监控 `History list length` 与长事务，并保持 MySQL 8.0 默认的独立 Undo 表空间 + `innodb_undo_log_truncate = ON`。',
      ],
      quiz: [
        {
          q: '为什么在 InnoDB 中，修改 Undo 页本身也会产生 Redo Log？',
          options: [
            '为了方便主从复制同步 Undo Log',
            'Undo 页同样是在 Buffer Pool 内存中修改的；记录其 Redo Log 可确保异常断电重启后能先恢复出完整的 Undo 页，从而正确回滚断电前未提交的事务',
            'Redo Log 无法单独工作，必须和 Undo 合并存储',
            '只是 MySQL 的历史冗余设计，8.0 已经取消',
          ],
          answer: 1,
          explain: '崩溃恢复采用“先 Redo 前滚（恢复所有页，包含数据页和 Undo 页），再 Undo 回滚未提交事务”的 ARIES 经典思路，因此 Undo 页的修改必须写 Redo Log。',
        },
        {
          q: '监控告警显示线上 MySQL 的 `History list length` 持续飙升至 500 万且居高不下，同时全库查询明显变慢，最先应该排查什么？',
          options: [
            '是否存在长时间未提交的事务（哪怕它只执行了一条 `SELECT`）阻塞了 Purge 线程回收旧版本',
            '是否关闭了查询缓存',
            '表主键是不是自增的',
            '`max_allowed_packet` 是否太小',
          ],
          answer: 0,
          explain: '哪怕一个只读长事务也会占着一个老 ReadView，导致全局 Purge 线程寸步难行，History List 无限拉长，不仅撑大 Undo 空间，还让所有普通查询扫描大量死版本记录。',
        },
        {
          q: '一个事务执行 `DELETE FROM orders WHERE id = 100` 并 `COMMIT` 后，InnoDB 会立刻在提交瞬间把这行从 B+ 树叶子页里物理擦除。',
          answer: false,
          explain: '`DELETE` 只是先给行打上 `delete_mask = 1` 标记（Delete Mark），因为提交瞬间可能还有更老的并发事务需要通过 ReadView 看到这行；真正的物理删除由后台 Purge 线程异步完成。',
        },
      ],
    },

    {
      id: 'binlog-2pc',
      title: 'Binlog、两阶段提交与双 1 配置',
      group: 'log',
      summary: 'Server 层的逻辑归档日志 Binlog 负责复制与时间点恢复，靠两阶段提交（2PC）与 Redo Log 严丝合缝对齐。',
      hook: '为什么事务提交非要把 Redo Log 拆成 `prepare` 和 `commit` 两步，中间夹着写 Binlog？直接“先写完 Redo 再写 Binlog”不行吗？',
      difficulty: 3,
      minutes: 22,
      tags: ['Binlog', '两阶段提交', '双1配置', 'ROW格式', 'BLGC'],
      prereq: ['redo-log'],
      related: ['crash-recovery', 'replication', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'compare',
          title: 'Redo Log vs Binlog 核心差异一览',
          items: [
            {
              title: 'Redo Log（InnoDB 专属）',
              tag: '崩溃恢复 (Crash-Safe)',
              md: '物理/生理日志，记录“某页偏移处改了什么字节”；固定大小 **循环写**；事务执行过程中持续写入。',
              pros: ['恢复极快，支撑 WAL 与事务持久性'],
              verdict: '管单机断电不丢',
            },
            {
              title: 'Binlog（Server 层通用）',
              tag: '主从复制 & 归档恢复 (PITR)',
              md: '逻辑日志，记录 SQL 语句或行变更前后镜像；**追加写**（写满 `max_binlog_size` 自动切新文件）；事务 **提交时** 一次性写出。',
              pros: ['跨引擎通用、支持主从同步、支持全量备份 + Binlog 任意时间点恢复与数据订阅（Canal/Debezium）'],
              verdict: '管数据复制与历史回溯',
            },
          ],
        },
        {
          type: 'table',
          title: 'Binlog 三种格式对比（生产无脑选 ROW！）',
          headers: ['格式', '记录内容', '优缺点与生产建议'],
          rows: [
            ['`STATEMENT`', '记录原始 SQL 文本', '日志体积小，但遇到 `NOW()`、`UUID()`、`LIMIT` 无序删除或函数极易导致 **主从数据不一致**，已淘汰'],
            ['**`ROW`（8.0 默认 / 必选）**', '精确记录每一行修改前后的列值镜像', '**100% 保证主从一致**，且支持误操作闪回（binlog2sql）；缺点是大批量 `UPDATE/DELETE` 会产生海量日志（配合 `binlog_row_image=FULL` 或 `MINIMAL`）'],
            ['`MIXED`', '默认 Statement，不安全语句自动切 Row', '规则隐晦且不利于 CDC 监听（Canal 等工具强制要求 `ROW` 格式），不推荐'],
          ],
        },
        {
          type: 'section',
          title: '核心机制：为什么必须用内部两阶段提交（2PC）？',
          md: '因为 Redo Log 和 Binlog 是 **两个完全独立的文件系统写入动作**。假设不用 2PC，无论先写谁，只要写完第一个后突然断电，就会酿成 **主库数据与从库（或归档备份）永久不一致** 的严重事故：\n- **先写完 Redo 再写 Binlog 时断电**：主库重启靠 Redo 恢复了这笔扣款，但 Binlog 里没有它 → 从库和用 Binlog 恢复出来的备库 **少了这笔扣款**！\n- **先写完 Binlog 再写 Redo 时断电**：主库重启认为事务没提交丢弃了扣款，但 Binlog 里已经发出去了 → 从库 **多了一笔幽灵扣款**！',
        },
        {
          type: 'mermaid',
          title: 'InnoDB + Binlog 内部两阶段提交（2PC）与故障判定点',
          code: `
            sequenceDiagram
              participant Exec as Server 执行器
              participant Eng as InnoDB (Redo Log)
              participant Bin as Server (Binlog)
              Exec->>Eng: 阶段 1 (Prepare)：写 Redo Log 置为 prepare 状态并落盘 (带 XID)
              Note over Eng,Bin: 崩溃点 A：Binlog 还没写<br/>重启发现 Redo prepare 且无 Binlog XID → 回滚 (双边均无)
              Exec->>Bin: 阶段 2a：写 Binlog (带相同 XID) 并 fsync 落盘
              Note over Eng,Bin: 崩溃点 B：Binlog 已落盘、Redo 仍 prepare<br/>重启核对 Binlog 存在完整 XID → 补提交 (双边均有)
              Exec->>Eng: 阶段 2b (Commit)：把 Redo Log 标记为 commit 状态
              Exec-->>Exec: 返回客户端 COMMIT 成功
          `,
        },
        {
          type: 'callout',
          style: 'key',
          md: '**生产金融级“双 1 配置”**（保证主从与单机零数据丢失）：\n1. **`innodb_flush_log_at_trx_commit = 1`**：每次提交 Redo Log 必 `fsync` 落盘；\n2. **`sync_binlog = 1`**：每次提交 Binlog 必 `fsync` 落盘（设为 0 由 OS 决定刷盘，设为 N 每 N 个事务组刷一次，断电会丢最多 N 组事务的 Binlog）。\n\n同时依靠 **BLGC（Binlog Group Commit，三阶段队列 Flush / Sync / Commit）** 把同一批并发事务的 Redo 和 Binlog 落盘合并成极少的磁盘 `fsync`，大幅削弱双 1 的性能损耗。',
        },
      ],
      takeaways: [
        'Redo Log（InnoDB 物理循环写）保单机崩溃安全；Binlog（Server 逻辑追加写）保主从复制与时间点恢复，线上必配 `binlog_format = ROW`。',
        '内部 **两阶段提交（2PC）** 通过共享 `XID` 把 Redo `prepare` → Binlog 落盘 → Redo `commit` 绑成原子逻辑：重启时凡 `prepare` 事务均以 **Binlog 是否完整落盘** 作为提交/回滚的唯一裁决依据。',
        '核心业务坚持 **双 1 配置**（`innodb_flush_log_at_trx_commit = 1` 且 `sync_binlog = 1`），高并发性能由 **BLGC 组提交** 托底；别忘了设置 `binlog_expire_logs_seconds`（8.0 默认 30 天，线上常设 7 天）防止磁盘爆满。',
      ],
      quiz: [
        {
          q: '在两阶段提交中，事务的 Redo Log 已经写入并处于 `prepare` 状态，且对应的 Binlog 也已经完整刷盘（带有 `XID`），但就在把 Redo 改成 `commit` 标记前服务器突然断电了。重启崩溃恢复时会怎么处理这个事务？',
          options: [
            '因为 Redo 还没写 `commit`，直接把该事务回滚',
            '发现 Redo 处于 `prepare` 且在 Binlog 里找到了对应的完整 `XID` 事务，InnoDB 会自动将其 **提交**，保证主库与 Binlog/从库完全一致',
            '启动失败报错，必须人工删除 Binlog',
            '丢弃该事务的 Redo Log 并清空表',
          ],
          answer: 1,
          explain: '2PC 的裁决规则非常简洁：既然 Binlog 已经完整落盘（极可能已经被从库拉走回放了），恢复时就必须以 Binlog 为准补做提交，绝不能回滚，从而确保主从 100% 一致！',
        },
        {
          q: '为什么要避免在生产环境使用 `binlog_format = STATEMENT`？以下原因正确的有？（多选）',
          options: [
            '包含 `UUID()`、非确定性函数或无 `ORDER BY` 的 `DELETE ... LIMIT` 在主从执行可能产生不同结果，引发主从数据漂移',
            '在 RC 隔离级别下无法安全使用 STATEMENT 格式（MySQL 会直接拒绝或要求切 ROW）',
            '数据同步生态（如 Canal / Debezium / gh-ost）依赖 ROW 格式的行级前后镜像',
            'STATEMENT 格式完全不支持 `INSERT` 语句',
          ],
          answer: [0, 1, 2],
          explain: 'STATEMENT 的致命弱点是非确定性执行导致主从不一致以及无法支撑行级 CDC 与闪回；MySQL 5.7.7+ 与 8.0 已将 `ROW` 设为默认格式。',
        },
        {
          q: '把 `sync_binlog` 设为 `100`（每 100 次事务组提交才 fsync 一次 Binlog），主机突然断电时可能丢失最近几十个已提交事务的 Binlog，导致从库少数据。',
          answer: true,
          explain: '未 `fsync` 落盘的 Binlog 还停留在 OS Page Cache，整机断电即丢失；此时即便主库 Redo 还在（若 `flush_log=1`），也会破坏双 1 下的主从严格一致。',
        },
      ],
    },

    {
      id: 'crash-recovery',
      title: '崩溃恢复全流程：从宕机到重启',
      group: 'log',
      summary: '把 Doublewrite、Checkpoint、Redo、Binlog 和 Undo 拼成闭环，看懂断电重启后 InnoDB 如何自愈。',
      hook: '机房突然拔电源，重启 `mysqld` 时错误日志刷出 `Starting crash recovery...`——短短几秒内，InnoDB 到底是按什么顺序把残缺内存与磁盘拼回完好状态的？',
      difficulty: 3,
      minutes: 18,
      tags: ['崩溃恢复', 'ARIES', 'RTO', 'Doublewrite', '前滚回滚'],
      prereq: ['flush-doublewrite', 'undo-log', 'binlog-2pc'],
      related: ['ops-troubleshooting'],
      blocks: [
        {
          type: 'callout',
          style: 'analogy',
          md: '崩溃恢复就像 **灾难后的账房重建**：① 先把被火烧毁半截的账页用保险柜复印件补全（**Doublewrite 修半写页**）；② 从上次封账日（**Checkpoint LSN**）开始，按流水本把之后每一笔变动重新抄一遍，恢复出断电瞬间的完整现场（**Redo 前滚**）；③ 逐笔核对公章簿（**Binlog XID**），盖齐章的确认入账、没盖章的半截业务按底单原路退回（**Undo 回滚**）！',
        },
        {
          type: 'mermaid',
          title: 'MySQL 异常断电重启后的 5 步崩溃恢复闭环',
          code: `
            flowchart TB
              Boot["MySQL 异常重启启动 InnoDB"] --> S1["① 扫描 Doublewrite 双写区<br/>对比 .ibd 页头/页尾校验和，用完整副本修复所有断裂页"]
              S1 --> S2["② 读取最新 Checkpoint LSN<br/>定位 Redo Log 重放起点"]
              S2 --> S3["③ Redo 前滚 (Analysis & Redo)<br/>顺序重放 LSN > 页头 LSN 的所有日志<br/>(同时恢复数据页 + Undo 页，还原断电瞬间现场)"]
              S3 --> S4{"④ 核对所有处于 prepare 状态的事务<br/>去最后一个 Binlog 查是否存在完整 XID？"}
              S4 -->|"Binlog 有完整 XID"| Commit["补做提交 (Commit)<br/>保证主从与备份一致"]
              S4 -->|"Binlog 无此 XID / 活跃未提交事务"| Rollback["⑤ 利用已恢复的 Undo Log<br/>将未提交事务全部回滚 (Undo)"]
              Commit --> Ready["数据库一致性恢复完成，对外提供服务！"]
              Rollback --> Ready
          `,
        },
        {
          type: 'steps',
          title: '深度剖析：为什么必须“先 Redo 前滚，再 Undo 回滚”？',
          steps: [
            { title: '疑问：未提交的事务干嘛还要先 Redo 一遍再 Undo 掉？', md: '因为 InnoDB 采用 **Steal / No-Force** 策略（未提交事务改过的脏页可能已经被刷进磁盘，已提交事务的脏页可能还在内存没刷盘），并且 **Undo 页本身的修改也是靠 Redo 记录的**。' },
            { title: '第一步 Redo 还原“断电前最后一微秒的完整历史”', md: '不管事务有没有提交，只要把 Checkpoint 之后的 Redo 全部按顺序重放到页上，所有数据页（含 B+ 树结构）和 **Undo 页** 就 100% 还原成了断电那一刻的精确内存状态。' },
            { title: '第二步按 Binlog XID 裁决 + Undo 精准擦除未提交痕迹', md: '此时 Undo 页已经完好无损，InnoDB 可以极其安全地按逻辑反向操作把所有未提交的事务逐个回滚（并且回滚操作自身也会写 Redo，万一恢复中途再次断电依然能继续恢复！）。' },
          ],
        },
        {
          type: 'callout',
          style: 'warn',
          md: '**线上恢复慢（RTO 长）的头号元凶是什么？** 不是 Redo 重放本身，而是 **断电前刚好有一个跑了半小时的大事务（例如一次 `DELETE` 500 万行）还没提交**！重启后前滚几秒就结束了，但随后回滚这个 500 万行的大事务可能会卡住几十分钟——虽然 InnoDB 允许把部分回滚放到后台线程异步做，但该大事务持有的行锁与 I/O 依然会严重影响重启后的业务！因此线上批量删改务必 **分批小事务（每次 1000～5000 行）**。',
        },
      ],
      takeaways: [
        '崩溃恢复四步口诀：**① 双写修半页 → ② Checkpoint 起步 Redo 前滚（含 Undo 页）→ ③ 查 Binlog XID 裁决 prepare 事务 → ④ Undo 回滚未提交事务**。',
        '恢复期间依赖页头 `FIL_PAGE_LSN` 跳过已刷盘的旧日志，天然幂等，即使恢复中途二次断电也能安全重启。',
        '缩短故障 RTO 的实战要点：控制合理的 Redo 容量、配好 `innodb_io_capacity` 避免攒太多脏页，以及 **严禁超大单事务**（避免重启漫长回滚）。',
      ],
      quiz: [
        {
          q: 'MySQL 异常断电重启执行崩溃恢复时，以下四个动作的正确先后顺序是？',
          options: [
            'Undo 回滚 → Redo 前滚 → 双写修复 → 核对 Binlog',
            '双写缓冲修复半写页 → 从 Checkpoint 起 Redo 前滚（含 Undo 页）→ 核对 Binlog 裁决 prepare 事务 → Undo 回滚未提交事务',
            '核对 Binlog → 双写修复 → Undo 回滚 → Redo 前滚',
            '只需重放 Binlog，无需 Redo 与双写',
          ],
          answer: 1,
          explain: '必须先保证磁盘页完整（Doublewrite），再重放物理增量日志还原完整数据页与 Undo 页（Redo），最后结合 Binlog XID 裁决并逻辑回滚未提交事务（Undo）。',
        },
        {
          q: '断电前有一个执行了 20 分钟的大事务正在批量更新 300 万行但尚未 `COMMIT`。断电重启后，InnoDB 为什么依然要先重放这个未提交事务的 Redo Log？',
          options: [
            'InnoDB 搞错了，准备把这个大事务直接提交',
            '因为该大事务修改过的部分脏页及对应的 Undo 页可能处于半落盘状态，必须先通过 Redo 前滚还原出一致的页结构和完整 Undo 页，才能安全地执行逻辑回滚',
            '因为 Redo Log 里没有记录事务是否提交',
            '为了让 Buffer Pool 预热',
          ],
          answer: 1,
          explain: '这就是经典 ARIES 恢复算法的“Repeating History（重现历史）”原则：先物理还原至断电瞬间的一致页状态（含完整 Undo），再做逻辑 Undo 回滚。',
        },
      ],
    },

    /* ==================== GROUP 6: 复制、高可用与运维排障 ==================== */
    {
      id: 'replication',
      title: '主从复制、GTID 与主从延迟',
      group: 'ops',
      summary: '拆解主从三线程与并行回放原理，吃透异步/半同步复制、GTID 演进与读写分离延迟解法。',
      hook: '为什么用户刚下单支付成功，立刻刷新订单列表（路由到从库）却提示“订单不存在”？从库硬件明明和主库一样强，为什么主从延迟还是越拉越大？',
      difficulty: 3,
      minutes: 22,
      tags: ['主从复制', 'GTID', '半同步', '并行复制', '主从延迟'],
      prereq: ['binlog-2pc'],
      related: ['ha-sharding', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'mermaid',
          title: 'MySQL 主从复制核心三线程架构（+ WRITESET 并行回放）',
          code: `
            flowchart LR
              subgraph Primary["主库 (Primary / Source)"]
                PCommit["事务提交"] --> PBin["写入本地 Binlog"]
                PBin --> Dump["Binlog Dump 线程<br/>(实时推送事件)"]
              end
              subgraph Replica["从库 (Replica)"]
                IO["IO 线程<br/>(Receiver)"] --> Relay["写入本地 Relay Log<br/>(中继日志)"]
                Relay --> Coord["SQL 协调线程<br/>(Coordinator)"]
                Coord --> W1["Worker 线程 1"]
                Coord --> W2["Worker 线程 2"]
                Coord --> W3["Worker 线程 N"]
                W1 --> RData["重放写入从库 InnoDB"]
                W2 --> RData
                W3 --> RData
              end
              Dump -->|"网络传输 Binlog Events"| IO
              IO -.->|"若开启增强半同步 (After-Sync)<br/>落盘 Relay Log 后回 ACK"| PCommit
          `,
          caption: 'MySQL 8.0.22+ 官方术语已将 Master/Slave 逐步替换为 Source/Replica（`SHOW REPLICA STATUS`）',
        },
        {
          type: 'compare',
          title: '异步复制 vs 增强半同步复制（After-Sync）vs 全同步（MGR）',
          items: [
            {
              title: '异步复制（默认）',
              tag: '高性能 / 可能丢数据',
              md: '主库写完 Binlog 立刻返回客户端成功，不等待从库接收。',
              pros: ['写入延迟最低，不受从库网络抖动影响'],
              cons: ['主库突然宕机且磁盘不可恢复时，尚未传给从库的最新事务会 **丢失**'],
              verdict: '适合容忍极短窗口丢数据的非核心业务或只读报表库',
            },
            {
              title: '增强半同步（After-Sync）',
              tag: '线上主从高可用标配',
              md: '主库写完 Binlog 后，**必须等至少 1 个从库把事件落盘 Relay Log 并回 ACK**，主库才执行引擎 Commit 并返回客户端成功！',
              pros: ['主库宕机后，任何已返回客户端成功的事务 **至少已落盘在一台从库的 Relay Log 中**，实现近似 RPO = 0', '避免了旧版 After-Commit 幻读问题'],
              cons: ['每次提交多一次同机房 RTT 网络往返（约 0.3～1ms）；超时后可自动退化为异步防止主库卡死'],
              verdict: '传统主从架构兼顾高可靠与性能的最佳平衡',
            },
            {
              title: '组复制 MGR（基于 Paxos）',
              tag: '金融级强一致',
              md: '事务提交前需经过集群 **多数派节点（如 3 节点中 ≥2 个）共识通过并写 Relay Log**。',
              pros: ['原生防脑裂、自动选主、强一致高可用'],
              cons: ['对网络抖动敏感、大事务易触发流控，运维复杂度高于传统主从'],
              verdict: '见 [[ha-sharding|高可用架构与分库分表演进]]',
            },
          ],
        },
        {
          type: 'cards',
          title: '主从延迟（Seconds_Behind_Source）飙升的 5 大元凶与对策',
          cols: 2,
          items: [
            { icon: '🐘', title: '1. 主库执行大事务 / 大 DDL', md: '主库跑了 10 分钟才提交的大事务（如一次删 100 万行），提交后才整包发给从库，从库至少滞后 10 分钟起步！**对策：拆小事务 + 用 `gh-ost` 限速变更。**' },
            { icon: '🐌', title: '2. 从库并行复制未配好', md: '早期单 SQL 线程完全追不上主库多线程并发写！**对策：开启 `binlog_transaction_dependency_tracking = WRITESET`（MySQL 8.0 最强并行策略，按行哈希判冲突，不冲突的事务全并发回放！）+ `replica_parallel_workers = 8～16`。**' },
            { icon: '🔑', title: '3. 表没有主键！（ROW 格式灾难）', md: '在 `ROW` 格式下主库删/改 1 万行，若表无主键，从库回放每一行都要 **全表扫描** 找目标行，延迟瞬间飙到几小时！**对策：全库强制显式主键（`sql_require_primary_key = ON`）。**' },
            { icon: '📊', title: '4. 从库承载了过多重型慢查询', md: '大量离线报表全表扫把从库 I/O 和 CPU 吃光，导致 SQL Worker 抢不到资源。**对策：独立拆出专用离线只读从库，与线上业务从库隔离。**' },
          ],
        },
        {
          type: 'table',
          title: '读写分离下“刚写完立刻读不到”的 4 种工程解法',
          headers: ['方案', '实现方式', '适用场景与代价'],
          rows: [
            ['**1. 写后强制走主库（最常用）**', '核心链路（下单后查订单详情、支付回调）直接路由主库；或给用户维度写一个短 TTL（如 3 秒）的 Redis 标记，3 秒内该用户读走主库', '简单稳定、零数据库改造，90% 互联网业务首选'],
            ['**2. 配合半同步 + GTID 位点等待**', '主库返回当前事务 GTID，读从库前执行 `SELECT WAIT_FOR_EXECUTED_GTID_SET(gtid, timeout)` 等从库追平再查，超时回退主库', '强一致读，几乎不额外加压主库；但高延迟时会拖慢读响应'],
            ['**3. 读主库写后直接返回结果**', '写接口直接返回新创建对象给前端展示，或先读缓存', '从业务交互层直接消灭无意义的“写后即查从库”'],
            ['**4. 延迟摘除从库**', '监控到某从库延迟超过阈值（如 2 秒）自动切出读负载均衡池', '兜底保护，防止慢从库影响全局体验'],
          ],
        },
        {
          type: 'callout',
          style: 'tip',
          md: '**为什么 8.0 必须开启 GTID（Global Transaction Identifier）？** 传统复制靠 `(binlog_file, position)` 定位，主库宕机换新主时，每个从库的文件名和偏移量都不一样，重新找同步位点极其容易出错。开启 `gtid_mode = ON` 后，每个事务在全集群拥有全局唯一编号 `server_uuid:trx_no`，切换主从只需一句 `SOURCE_AUTO_POSITION = 1`，从库自动比对缺了哪些 GTID 精准补齐！',
        },
      ],
      takeaways: [
        '主从复制核心是 **Binlog Dump（主）→ IO 线程写 Relay Log（从）→ 多线程 SQL Worker 并行回放（从）**。',
        '生产主从复制三大黄金配置：**`binlog_format = ROW`** + **`gtid_mode = ON`** + **`WRITESET` 并行复制**（核心库叠加 **增强半同步 After-Sync**）。',
        '根治主从延迟：消灭无主键表与超大事务、隔离离线慢查；解决读写分离一致性首选 **关键读强制走主库** 或 **GTID 位点等待**。',
      ],
      quiz: [
        {
          q: '在 `binlog_format = ROW` 模式下，一张 500 万行且 **没有主键也没有任何索引** 的表在主库执行 `DELETE FROM t WHERE create_time < ...` 删除了 5000 行，从库回放时为什么会出现极端严重的主从延迟？',
          options: [
            'ROW 格式不支持同步 `DELETE`',
            'ROW 格式记录了 5000 条独立的行删除镜像；因为没有主键或索引，从库每回放 1 行删除都要做一次 500 万行的全表扫描，相当于全表扫 5000 遍！',
            '从库会先自动建主键再删除',
            'Binlog 文件传输被截断',
          ],
          answer: 1,
          explain: '这是生产环境中最惨烈的主从延迟事故之一！5000 次全表扫 500 万行可能让从库卡死好几天。开启 MySQL 8.0 的 `sql_require_primary_key = ON` 可从源头杜绝无主键表上线。',
        },
        {
          q: '增强半同步复制（`AFTER_SYNC`，MySQL 5.7+ 默认）相比早期 `AFTER_COMMIT` 半同步，最大的改进是什么？',
          options: [
            '不再需要写 Relay Log',
            '主库在收到从库 Relay Log 落盘 ACK **之前** 不会提交存储引擎事务，因此其他客户端在收到 ACK 前也看不到这条数据，彻底避免了主库宕机后“刚才别人明明查到过、切主后数据凭空消失”的幻读事故',
            '完全消除了网络往返延迟',
            '可以让异步复制变成单线程',
          ],
          answer: 1,
          explain: '`AFTER_COMMIT` 先提交引擎再等从库 ACK，窗口期内其他会话已经在主库读到了新数据，一旦此刻主库宕机且从库没收到，切主后就出现“已读数据凭空消失”；`AFTER_SYNC` 把等 ACK 提前到引擎提交之前，完美堵住该漏洞。',
        },
        {
          q: '主库并发度很高但单事务都很小，如何最大化提升 MySQL 8.0 从库的并行回放速度？',
          options: [
            '把 `replica_parallel_workers` 设为 0',
            '开启基于 **`WRITESET`** 的事务依赖追踪（`binlog_transaction_dependency_tracking = WRITESET`）并配置合理的 `replica_parallel_workers`',
            '把 `binlog_format` 改回 `STATEMENT`',
            '关闭从库的 Buffer Pool',
          ],
          answer: 1,
          explain: '老式 `DATABASE` 按库并行（单库无效），`COMMIT_ORDER` 只能并行回放主库同一组提交的事务；而 `WRITESET` 通过计算每行修改主键的哈希集合，只要两个事务改的不是同一行，即使在主库先后提交也能在从库高并发回放！',
        },
      ],
    },

    {
      id: 'ha-sharding',
      title: '高可用架构与分库分表演进',
      group: 'ops',
      summary: '横向对比 MHA/Orchestrator 与 MGR 高可用选型，厘清何时真正需要分库分表以及它的隐性代价。',
      hook: '单表到 500 万行就必须分库分表吗？主库突然断网失联时，怎么防止选出两个主库造成可怕的“脑裂”双写？',
      difficulty: 3,
      minutes: 20,
      tags: ['高可用', 'MGR', 'Orchestrator', '分库分表', '脑裂'],
      prereq: ['replication'],
      related: ['ops-troubleshooting'],
      blocks: [
        {
          type: 'compare',
          title: '主流 MySQL 高可用（HA）方案选型对比',
          items: [
            {
              title: '半同步 + Orchestrator / MHA',
              tag: '成熟稳健 / 生态最广',
              md: '外部高可用调度器探活主库，故障时挑选 GTID 最新的从库提升为新主并自动修复拓扑。',
              pros: ['架构简单透明、对业务 SQL 侵入极小', 'Orchestrator 支持 Raft 自身高可用、可视化拓扑与优雅切主'],
              cons: ['切主存在数秒到十几秒短暂写不可用', '需配合 VIP / ProxySQL / DNS 与 Fencing 机制严防脑裂'],
              verdict: '大多数互联网公司 90% 业务的首选成熟方案',
            },
            {
              title: 'InnoDB Cluster / MGR',
              tag: '官方强一致 / Paxos 共识',
              md: '基于 XCom（Paxos 变体）的多节点组复制（3 或 5 节点），配合 MySQL Router 自动路由。',
              pros: ['多数派共识 **天然防脑裂**，主库挂了自动秒级选主且 RPO = 0', '支持单主模式（推荐）与多主模式'],
              cons: ['强烈依赖稳定低延迟内网，不适合超大事务（超 `group_replication_transaction_size_limit` 直接报错）', '全表必须 InnoDB 且有显式主键；多主模式冲突回滚开销高，**线上几乎一律用单主模式**'],
              verdict: '金融/交易等对 RPO=0 与防脑裂有极强诉求的核心账务库',
            },
            {
              title: '云原生存储计算分离 (Aurora / PolarDB)',
              tag: '云时代趋势',
              md: '底层分布式共享存储多副本强一致，计算节点无状态，主从共享同一份数据页，仅同步 Redo 指针。',
              pros: ['主从延迟压到毫秒级、秒级扩展只读节点、100TB 级海量存储无需手工分表'],
              cons: ['绑定特定云厂商生态'],
              verdict: '上云团队优先评估，能省去 80% 传统主从与分表运维负担',
            },
          ],
        },
        {
          type: 'callout',
          style: 'danger',
          md: '**高可用最怕什么？脑裂（Split-Brain）双写！** 如果原主库只是短暂网络抖动（机器没死），监控误判它挂了并把从库提成了新主，而老应用连接池还连着旧主继续写入，两边同时产生分叉数据——恢复几乎是灾难！防线：① 多点探测 + 仲裁机制（如 MGR 多数派 / Orchestrator Raft）；② 切主前强制对旧主执行 **Fencing（设 `super_read_only = ON`、杀连接或隔离网络）**；③ 路由切换优先用中间件/Proxy 而非易缓存的 DNS。',
        },
        {
          type: 'mermaid',
          title: '架构演进决策树：千万别为了“显得高级”过早分库分表！',
          code: `
            flowchart TB
              Prob["数据库扛不住了？先诊断真实瓶颈！"] --> Step1["① SQL 与索引调优 + 硬件升级<br/>(NVMe SSD / 加内存提 Buffer Pool)"]
              Step1 -->|"仍扛不住：读多写少"| Step2["② 加缓存 (Redis) + 读写分离 (多从库)"]
              Step1 -->|"仍扛不住：历史冷数据过多"| Step3["③ 冷热分离与历史归档<br/>(只留近 6 个月在线表，旧数据归档/进数仓)"]
              Step2 -->|"单库写 TPS 触顶 / 连接打满"| Step4["④ 垂直分库 (按业务域拆库)<br/>订单库 / 用户库 / 商品库独立部署"]
              Step3 -->|"单表在线热数据仍超 3000万～1亿行<br/>且写吞吐单机已到天花板"| Step5["⑤ 水平分库分表 (最后手段！)<br/>或评估分布式数据库 (TiDB / OceanBase)"]
          `,
        },
        {
          type: 'cards',
          title: '一旦选择水平分库分表，你必须咽下的 5 颗苦果',
          cols: 3,
          items: [
            { icon: '🔑', title: '分片键定生死', md: '选错分片键（如按 `order_id` 分片，但高频要按 `user_id` 查订单列表）会导致 **全分片广播扫库**！常需基因法或 ES 异构索引兜底。' },
            { icon: '🔗', title: '告别跨片 JOIN 与深分页', md: '跨库关联、跨库 `ORDER BY ... LIMIT 10000, 20` 性能惨不忍睹，必须在应用层改写或走宽表/搜索引擎。' },
            { icon: '⚖️', title: '分布式事务与扩容之痛', md: '本地 ACID 事务失效，需引入最终一致（本地消息表/MQ）或 Saga/TCC；二次扩容需双写迁移校验，复杂度呈指数暴涨！' },
          ],
        },
      ],
      takeaways: [
        '传统主从高可用推荐 **增强半同步 + Orchestrator + Proxy**，金融强一致选 **MGR（单主模式）**，云上优先评估 **存算分离**；任何方案必须有防脑裂 Fencing。',
        '**“单表超 500 万必须分表”早已过时！** 在现代 SSD + 大内存下，索引设计合理的表轻松扛住 3000 万～1 亿行；演进顺序永远是：**SQL/索引优化 → 缓存/读写分离 → 冷热归档 → 垂直分库 → 水平分库分表/分布式库**。',
        '水平分表前必须先确认核心查询维度（分片键）、异构查询方案（如 Binlog 同步 ES）以及一步到位的合理分片数（如 2 的幂次便于翻倍扩容）。',
      ],
      quiz: [
        {
          q: '某电商订单表目前有 1800 万行数据，其中近 3 个月活跃订单仅 150 万行，其余全是两年前的历史已完成订单；当前仅在高峰期偶发慢查询。最合理的优先优化策略是？',
          options: [
            '立刻拆成 64 库 256 表，全面改造为分布式事务',
            '先排查并优化慢查询索引，同时实施 **冷热分离/历史数据定期归档**（把旧订单迁入历史库或对象存储/数仓），把在线热表维持在几百万行以内',
            '把表引擎从 InnoDB 改成 MyISAM',
            '关闭 Binlog 提升速度',
          ],
          answer: 1,
          explain: '水平分库分表带来的业务与运维复杂度极高，是最后手段；针对大量历史冷数据，冷热归档 + 索引优化就能以极低成本根治性能问题。',
        },
        {
          q: '关于 InnoDB Group Replication（MGR）高可用集群的运维要点，以下哪些说法是正确的？（多选）',
          options: [
            '推荐部署奇数个节点（如 3 或 5 节点），以便在单节点或网络分区故障时靠多数派选主防脑裂',
            '生产环境通常推荐使用 **单主模式（Single-Primary）**，避免多主并发写入同一行引发大量分布式认证冲突回滚',
            'MGR 强制要求表使用 InnoDB 引擎且必须有显式主键',
            'MGR 适合频繁执行单次修改 500 万行的超大事务',
          ],
          answer: [0, 1, 2],
          explain: 'MGR 基于 Paxos 多数派共识，需要奇数节点、强制 InnoDB+主键、线上推荐单主模式；MGR 极度忌讳超大事务（默认单事务大小限制约 150MB，超限直接回滚报错且会引发节点逐出），D 错误。',
        },
      ],
    },

    {
      id: 'online-ddl',
      title: 'Online DDL 与大表无锁变更',
      group: 'ops',
      summary: '吃透 COPY / INPLACE / INSTANT 三种 DDL 算法与 gh-ost 原理，彻底杜绝线上改表引发锁库雪崩。',
      hook: '为什么在 MySQL 8.0 里给 1 亿行大表末尾加一个字段只要 0.02 秒，而修改一个字段的数据类型却能把整个线上服务拖垮 20 分钟？',
      difficulty: 3,
      minutes: 18,
      tags: ['Online DDL', 'INSTANT', 'INPLACE', 'gh-ost', 'MDL'],
      prereq: ['innodb-locks', 'tablespace-page'],
      related: ['replication', 'ops-troubleshooting'],
      blocks: [
        {
          type: 'compare',
          title: 'MySQL 8.0 三种 DDL 算法核心对比',
          items: [
            {
              title: 'INSTANT（8.0 秒级神器！）',
              tag: '毫秒完成 / 不重建表',
              md: '仅修改 InnoDB 数据字典中的元数据，**完全不碰现有数据页**！',
              pros: ['无论表有 100 万还是 10 亿行，加列/删列（8.0.29+ 支持任意位置加删列）都是 **瞬间完成**，零磁盘翻倍、零主从延迟'],
              cons: ['不支持改列类型、建二级索引、缩减 VARCHAR 等复杂操作；单表最多累积 64 次行版本变更（8.0.29+）'],
              verdict: '只要支持 INSTANT，显式声明 `ALGORITHM=INSTANT` 零风险秒过',
            },
            {
              title: 'INPLACE（原生 Online DDL）',
              tag: '允许并发 DML / 需留意 MDL 与从库延迟',
              md: '在 InnoDB 内部原地执行（或建临时表重建），期间把并发 DML 写入 **Row Log**，末尾短暂加 MDL 写锁重放增量后切换。',
              pros: ['执行主体期间 **不阻塞业务读写（`LOCK=NONE`）**，适用于加/删二级索引、大部分重建操作'],
              cons: ['头尾两瞬间仍需申请 **MDL 写锁**（若撞上长事务会引发全表堵死！）；大表重建在主库跑完发给从库，会造成 **剧烈主从延迟**，且无法中途暂停限速'],
              verdict: '中小表（< 5GB）配合超时重试安全可用；超大表改用 `gh-ost`',
            },
            {
              title: 'COPY（老式锁表拷贝）',
              tag: '全程禁写 / 线上严禁直接跑',
              md: 'Server 层新建临时表、把原表逐行拷贝过去再改名替换，**全程阻塞所有 DML 写操作**！',
              cons: ['修改列数据类型（如 `INT` → `BIGINT`）、改主键等会退化为 COPY，大表执行等于直接宣布业务停机'],
              verdict: '生产大表严禁直接执行 COPY DDL，必须走外部无锁变更工具',
            },
          ],
        },
        {
          type: 'mermaid',
          title: '大表无锁变更王者 gh-ost（无触发器）工作原理',
          code: `
            flowchart LR
              Orig["原表 orders"] -->|"① 建影子表 _orders_gho<br/>(已应用新表结构)"| Ghost["影子表 _orders_gho"]
              Orig -->|"② 分批小块拷贝存量数据<br/>(低速可随时暂停/限流)"| Ghost
              Bin["Binlog 流 (ROW)"] -->|"③ 伪装成从库拉取增量事件<br/>异步应用到影子表 (零触发器开销!)"| Ghost
              Ghost -->|"④ 追平后极短原子 RENAME 切换<br/>(严格控制切表超时防 MDL 雪崩)"| Swap["新表正式上线！"]
          `,
          caption: '相比早期依赖数据库触发器的 `pt-online-schema-change`，`gh-ost` 零触发器锁争用、支持实时动态限速与监控从库延迟自动暂停！',
        },
        {
          type: 'code',
          lang: 'sql',
          title: '线上安全执行 DDL 的防呆模板（防意外退化锁表 + 防 MDL 雪崩）',
          code: `
            -- 1. 强制设置本会话锁等待超时为 3 秒！拿不到 MDL 写锁立刻失败退出，绝不卡在队列里堵死线上读写！
            SET SESSION lock_wait_timeout = 3;

            -- 2. 显式指定 ALGORITHM 与 LOCK：如果该操作不支持 INSTANT / NONE，直接报错拒绝执行，绝不默默退化为 COPY 锁表！
            ALTER TABLE orders
              ADD COLUMN remark VARCHAR(128) NOT NULL DEFAULT '',
              ALGORITHM=INSTANT;

            -- 3. 创建二级索引时显式声明在线不锁写
            ALTER TABLE orders
              ADD INDEX idx_user_created (user_id, created_at),
              ALGORITHM=INPLACE, LOCK=NONE;
          `,
          highlight: [2, 7, 12],
          notes: [
            { line: 2, text: '神级保命参数！`lock_wait_timeout`（控制 MDL 等待）默认高达 1 年（31536000s）！改成 3 秒后，哪怕撞上长事务也会 3 秒自动退出，彻底消灭 MDL 排队雪崩。' },
            { line: 7, text: '显式要求 `ALGORITHM=INSTANT`；不满足时 MySQL 会直接报错提示，而不是偷偷锁表跑半小时。' },
            { line: 12, text: '`LOCK=NONE` 保证主体阶段允许并发增删改查；但在几千万行超大表上建索引仍建议评估 `gh-ost` 以控制主从延迟与 I/O。' },
          ],
        },
        {
          type: 'callout',
          style: 'tip',
          md: '**MySQL 8.0 容易踩的小坑**：在 8.0.29 之前，`INSTANT` 只能在 **表末尾** 加列；从 **MySQL 8.0.29 起**，任意位置加列（`AFTER col`）和删列均已支持 `INSTANT`！但无论如何，大表做非 `INSTANT` 变更前务必检查：**① 磁盘剩余空间 > 2 倍原表大小；② 是否有未提交长事务；③ 主从延迟阈值监控。**',
        },
      ],
      takeaways: [
        'DDL 搞垮线上的头号元凶不是“拷贝慢”，而是 **拿不到 MDL 写锁却死等排队** 挡住了后面所有正常请求；执行前务必 `SET SESSION lock_wait_timeout = 3`。',
        '能用 `ALGORITHM=INSTANT` 秒级完成的优先用，并养成 **显式声明 `ALGORITHM` 与 `LOCK=NONE`** 的好习惯，防止静默退化为全表锁 COPY。',
        '超过数 GB / 千万级大表的结构重建类变更，首选基于 Binlog 的 **`gh-ost`**（无触发器、可动态限流、自动感知从库延迟暂停）。',
      ],
      quiz: [
        {
          q: '在线上直接执行一条 `ALTER TABLE` 语句前，为什么 DBA 会强烈要求先执行 `SET SESSION lock_wait_timeout = 3;`？',
          options: [
            '为了加快表数据拷贝速度',
            '`lock_wait_timeout` 默认长达 1 年；一旦目标表上有未提交的长事务，DDL 拿不到 MDL 写锁就会挂在队列里阻塞后面全部读写请求。设为 3 秒可让 DDL 拿不到锁就快速失败，避免拖垮整库',
            '为了限制行锁超时时间为 3 秒',
            '为了强制启用 INSTANT 算法',
          ],
          answer: 1,
          explain: '注意区分：`innodb_lock_wait_timeout` 管的是 InnoDB 行锁等待，而 `lock_wait_timeout` 管的是 Server 层 **MDL 元数据锁等待**（默认 31536000 秒 = 1 年）！设为几秒是最廉价有效的防 MDL 雪崩护身符。',
        },
        {
          q: '相比 `pt-online-schema-change`（pt-osc），`gh-ost` 在高并发核心大表变更中的核心优势有哪些？（多选）',
          options: [
            '无需在原表创建 `INSERT/UPDATE/DELETE` 触发器，避免触发器带来的额外写放大与锁争用',
            '通过伪装从库读取 Binlog 异步重放增量，对主库写入事务的同步延迟影响极小',
            '支持在线动态调整并发限速、随时暂停/恢复，并自动监测从库延迟触阈值即暂停',
            '可以完全不需要磁盘额外空间',
          ],
          answer: [0, 1, 2],
          explain: '前三条正是 `gh-ost` 成为大厂主流的原因；但无论 `pt-osc` 还是 `gh-ost` 都需要创建一份完整的影子表，磁盘必须预留足够装下新表的空间，D 错误。',
        },
        {
          q: '在 MySQL 8.0 中，使用 `ALGORITHM=INSTANT` 在亿级大表末尾新增一个允许为 NULL 的列，依然需要拷贝整张表的数据页，耗时与表大小成正比。',
          answer: false,
          explain: '`INSTANT` 算法只修改数据字典的元数据，完全不重写任何已有数据页，耗时恒定在毫秒级，与表体积无关！',
        },
      ],
    },

    {
      id: 'ops-troubleshooting',
      title: '核心参数调优与线上排障手册',
      group: 'ops',
      summary: '汇总 MySQL 8.0 生产核心配置基线，并提供 CPU、I/O、连接打满与磁盘爆满的四板斧应急排障流。',
      hook: '半夜三点报警炸响：“核心订单库 CPU 100%、接口大面积超时！” 登进终端的前 60 秒，你应该先敲哪三条命令？',
      difficulty: 3,
      minutes: 22,
      tags: ['参数基线', '排障手册', 'CPU飙高', 'performance_schema', 'sys库'],
      prereq: ['buffer-pool', 'explain-slow-query', 'deadlock-troubleshoot', 'crash-recovery'],
      related: ['connector', 'flush-doublewrite', 'replication'],
      blocks: [
        {
          type: 'table',
          title: 'MySQL 8.0 生产核心参数黄金基线（以 16C 64G NVMe SSD 专用库为例）',
          headers: ['分类', '参数名', '推荐生产值', '踩坑警示'],
          rows: [
            ['内存', '`innodb_buffer_pool_size`', '40G ～ 48G（内存 65%～75%）', '别设超 80%，给 OS、线程与排序缓冲留余量防 OOM'],
            ['内存', '`innodb_buffer_pool_instances`', '8（每个实例 ≥ 1G）', '降低多核高并发下 Buffer Pool 内部锁竞争'],
            ['安全', '`innodb_flush_log_at_trx_commit` & `sync_binlog`', '**双 1**（均设为 `1`）', '核心业务防断电丢数据底线'],
            ['I/O', '`innodb_io_capacity` / `_max`', '2000～5000 / 4000～10000', '默认值 200 会让 NVMe SSD 周期性刷脏卡顿！'],
            ['日志', '`innodb_redo_log_capacity`（8.0.30+）', '4G ～ 16G', '平衡刷脏平滑度与宕机恢复耗时'],
            ['日志', '`binlog_format` / `binlog_expire_logs_seconds`', '`ROW` / `604800`（7 天）', '不设过期时间会把磁盘撑爆！'],
            ['锁与超时', '`innodb_lock_wait_timeout` / `innodb_print_all_deadlocks`', '5 ～ 15s / `ON`', '快速失败防雪崩，记录全部死锁便于事后复盘'],
            ['规范', '`slow_query_log` / `long_query_time` / `sql_require_primary_key`', '`ON` / `0.5～1s` / `ON`', '捕获慢 SQL + 彻底杜绝无主键表上线'],
          ],
        },
        {
          type: 'tabs',
          title: '线上四大突发故障应急排障手册（先止血，再溯源）',
          tabs: [
            {
              label: '🔥 CPU 飙升至 100%',
              blocks: [
                {
                  type: 'steps',
                  steps: [
                    { title: '1. 确认是 MySQL 进程且看清活跃线程', md: '用 `top -H` 确认是 `mysqld` 占满 CPU；立刻登录执行 `SHOW PROCESSLIST`（或查 `information_schema.processlist WHERE COMMAND != \'Sleep\' ORDER BY TIME DESC`）。' },
                    { title: '2. 揪出三类常见 CPU 杀手', md: '① **突增无索引慢查询 / 全表扫**（大表全在 Buffer Pool 里扫内存，I/O 不高但 CPU 直接 100%！）；② **大量并发排序/临时表**（`Using filesort / temporary`）；③ **热点行死锁检测风暴**（几百线程同时等同一把行锁）。' },
                    { title: '3. 应急止血与根治', md: '紧急 `KILL <id>` 杀掉异常拖垮全库的慢查（如离线导出 SQL）；随后取 Top SQL 跑 [[explain-slow-query|EXPLAIN ANALYZE]] 补索引或降级限流。' },
                  ],
                },
              ],
            },
            {
              label: '💽 磁盘 I/O 打满 / 延迟毛刺',
              blocks: [
                {
                  type: 'steps',
                  steps: [
                    { title: '1. 分清是读 I/O 爆还是写 I/O 爆', md: '用 `iostat -x 1` 看 `%util`、`r/s`、`w/s` 与 `await`。' },
                    { title: '2. 读 I/O 爆棚', md: '查 Buffer Pool 命中率是否骤降，通常是有新上线 SQL 做了大表全表扫描或索引失效把冷数据疯狂读入内存。' },
                    { title: '3. 写 I/O 爆棚 / 周期抖动', md: '查 `Innodb_buffer_pool_pages_dirty` 脏页比例与 [[flush-doublewrite|innodb_io_capacity]] 配置；或排查是否刚跑了大批量导入/删表/大事务导致 Redo Log 写满强制刷脏。' },
                  ],
                },
              ],
            },
            {
              label: '🚦 连接数打满 / 请求大面积卡死',
              blocks: [
                {
                  type: 'steps',
                  steps: [
                    { title: '1. 按 State 聚合看大家都在等什么！', md: '不要一行行肉眼翻几千条连接，用聚合 SQL：`SELECT STATE, COUNT(*) FROM information_schema.processlist GROUP BY STATE ORDER BY 2 DESC;` 一眼锁定瓶颈！' },
                    { title: '2. 对症下药', md: '- 大量 **`Waiting for table metadata lock`**：有长事务挡住了 DDL！立刻查 `innodb_trx` 杀长事务或先杀排队中的 DDL；\n- 大量 **`Updating / Locked`**：行锁堵塞！查 `performance_schema.data_lock_waits` 找到源头阻塞事务；\n- 大量 **`Sleep`**：应用连接池泄漏或未正确释放连接。' },
                  ],
                },
              ],
            },
            {
              label: '💣 磁盘空间告急（接近 100%）',
              blocks: [
                {
                  type: 'steps',
                  steps: [
                    { title: '1. 用 du 快速定位吃盘大户', md: '常见四大元凶：**Binlog 未清理**、**慢查询/通用日志忘关**、**长事务撑爆 Undo 表空间**、**异常 SQL 生成几十 GB 临时文件**。' },
                    { title: '2. 安全释放空间（严禁直接 rm 正在写的 Binlog！）', md: '- 清理 Binlog 必须用 `PURGE BINARY LOGS BEFORE ...`（切勿直接 `rm` 破坏 `.index` 文件！）；\n- 截断超大日志可用 `truncate -s 0` 或切文件；\n- 杀掉生成巨型临时表的慢查后临时空间会自动归还。' },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'code',
          lang: 'sql',
          title: 'MySQL 8.0 运维急救箱：4 条一键诊断 SQL（基于 sys & performance_schema）',
          code: `
            -- 1. 按状态聚合当前活跃连接，3 秒定位是 MDL 阻塞、行锁还是慢查询堆积
            SELECT COMMAND, STATE, COUNT(*) AS cnt
            FROM information_schema.processlist
            GROUP BY COMMAND, STATE ORDER BY cnt DESC;

            -- 2. 查找运行超过 30 秒的未提交长事务（MDL 阻塞与 Undo 膨胀头号元凶）
            SELECT trx_id, trx_mysql_thread_id, trx_started, trx_rows_locked, trx_rows_modified, trx_query
            FROM information_schema.innodb_trx
            WHERE TIME_TO_SEC(TIMEDIFF(NOW(), trx_started)) > 30
            ORDER BY trx_started;

            -- 3. 利用 sys 库直接看总耗时最高的 Top 10 归一化 SQL（无需翻慢日志文件！）
            SELECT query, exec_count, total_latency, avg_latency, rows_examined_avg
            FROM sys.statement_analysis
            ORDER BY total_latency DESC LIMIT 10;

            -- 4. 找出从未被使用过的冗余索引，给写入减负
            SELECT object_schema, object_name, index_name
            FROM sys.schema_unused_indexes
            WHERE object_schema NOT IN ('mysql', 'sys', 'performance_schema');
          `,
          highlight: [2, 8, 14, 19],
          notes: [
            { line: 2, text: '比直接 `SHOW PROCESSLIST` 高效十倍，瞬间看出成百上千条线程到底卡在哪个状态。' },
            { line: 8, text: '拿到 `trx_mysql_thread_id` 后，经业务确认即可 `KILL <thread_id>` 迅速止血。' },
            { line: 14, text: '`sys` 库把晦涩的 `performance_schema` 封装成了人类可读的视图，强烈建议熟用。' },
            { line: 19, text: '注意仅在实例持续运行足够长周期（如覆盖完整月结任务）后再参考 `schema_unused_indexes` 删索引。' },
          ],
        },
        {
          type: 'callout',
          style: 'warn',
          md: '**线上排障绝对红线**：① 故障时 **先留现场再止血**（保存一份 `SHOW PROCESSLIST`、`SHOW ENGINE INNODB STATUS`、监控截图），否则杀完进程就再也找不到根因；② 磁盘满时 **切忌直接 `rm -f` 删除正在写入的 Binlog 或 `.ibd` 文件**（前者破坏索引导致主从断链，后者在进程释放句柄前根本不会释放磁盘空间且直接毁表）；③ 切勿在未查明原因时直接 `kill -9 mysqld`——大事务重启回滚可能让你多停机半小时！',
        },
      ],
      takeaways: [
        '生产参数核心抓四块：**Buffer Pool（65%～75% 内存）**、**双 1 持久化**、**适配 SSD 的 `innodb_io_capacity`**、**合理的超时与日志过期策略**。',
        '线上排障遵循 **“看监控定维度（CPU/IO/连接/磁盘）→ 聚合 Processlist & `data_lock_waits` & `innodb_trx` 锁元凶 → 留现场再止血 → `EXPLAIN ANALYZE` 根治”**。',
        '善用 MySQL 8.0 内置的 **`sys` 库** 与 **`performance_schema`**，不用登服务器翻日志也能秒级定位 Top 慢 SQL、锁等待链与冗余索引。',
      ],
      quiz: [
        {
          q: '一台线上 MySQL 8.0 服务器突然出现 CPU 100%，但 `iostat` 显示磁盘 I/O 几乎为 0，最可能的原因是什么？',
          options: [
            '磁盘彻底损坏无法读写',
            '高并发执行了无索引全表扫描或大量内存排序，且数据几乎全在 Buffer Pool 内存里，因此完全不触发磁盘 I/O 却把 CPU 算力吃满',
            'Binlog 文件写满了磁盘',
            '从库 IO 线程断开了',
          ],
          answer: 1,
          explain: '这是一个非常典型的生产现象！当热表全在 Buffer Pool 里时，一条漏建索引的高频全表扫描 SQL 不会造成任何物理读盘（I/O ≈ 0），但每秒扫描数千万内存行会瞬间把所有 CPU 核心打到 100%！',
        },
        {
          q: '发现 MySQL 服务器磁盘使用率飙到 98%，检查发现是旧 Binlog 占了 300GB，以下哪种清理方式是 **正确且安全** 的？',
          options: [
            '直接在 Linux 终端执行 `rm -f mysql-bin.0000*`',
            '在 MySQL 客户端执行 `PURGE BINARY LOGS BEFORE ...`（或 `PURGE BINARY LOGS TO ...`），并设置合理的 `binlog_expire_logs_seconds`',
            '立刻 `kill -9` 杀掉 `mysqld` 进程',
            '把 `innodb_buffer_pool_size` 调小',
          ],
          answer: 1,
          explain: '必须通过 `PURGE BINARY LOGS` 让 MySQL 同步更新 `mysql-bin.index` 并避开仍在被从库读取的文件；直接 `rm` 会导致索引文件错乱甚至主从复制中断。',
        },
        {
          q: '线上 `SHOW PROCESSLIST` 显示几百条业务查询全部卡在 `Waiting for table metadata lock`，最优先的应急止血排查动作是？',
          options: [
            '调大 `max_connections` 到 10000',
            '排查 `information_schema.innodb_trx` 中长时间未提交的事务以及队列中等待的 DDL 语句，按业务影响优先终止堵塞源头（或先 Kill 阻塞排队的 DDL）',
            '把隔离级别改成 RU',
            '执行 `ANALYZE TABLE`',
          ],
          answer: 1,
          explain: '调大连接数只会雪上加霜；立刻定位“长事务 + MDL 写锁 DDL”这对阻塞组合，先 Kill 正在排队的 DDL 可瞬间放行所有业务查询，再清理异常长事务。',
        },
      ],
    },
  ],
};
