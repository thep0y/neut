# Solid 2 后续计划：信号 / Store 选型审计

> 状态：**待排期**。Solid 1.9 → 2.0 迁移已合入 main，本计划作为后续 minor/refactor 版本。
> 背景：迁移过程中已对部分对象/数组状态使用 `createSignal`，需要按“读取粒度 + 写入方式 + 外部 API”重新审视，但不做无差别迁移。
> 注意：默认值策略已统一为 `untrack` 一次性快照（见 [docs/architecture.md](./docs/architecture.md) §3；背景见 [AUDIT_REPORT.md](./AUDIT_REPORT.md) P1-06 与 §2 判据 11/12），不再列为待排期问题；本计划只负责 signal/store 选型审计。

## 1. 结论先行

`createSignal` 与 `createStore` 的选择依据不是数据类型，而是访问模式：

| 场景 | 推荐 |
| :--- | :--- |
| 整个对象/数组作为原子快照替换，订阅者关心整体 | `createSignal` |
| 受控状态切片要原样交给外部 API（TanStack Table 风格） | `createSignal` |
| 小对象/短数组，字段总是一起变化 | `createSignal` |
| 需要按 key/索引独立订阅，只更新单个字段 | `createStore` |
| 数组/嵌套对象需要路径写入、增删改且局部更新频繁 | `createStore` |

`createStore` 有 proxy、路径写入和普通对象身份泄漏成本，不能因为“值是对象”就默认迁 store。

## 2. 当前使用情况

### 已使用 `createStore` 的位置

- Toast 当前列表：`src/components/toast/state/store.ts`
- Accordion 展开项映射：`src/components/accordion/Accordion/Accordion.context.tsx`
- Tabs trigger/content id 映射：`src/components/tabs/Tabs/Tabs.context.tsx`
- Select items 元数据：`src/components/select/Select/Select.tsx`
- Combobox disabledMap：`src/components/combobox/Combobox/Combobox.tsx`
- Resizable 面板尺寸：`src/components/resizable/resizable.sizes.ts`

### 继续保留 `createSignal` 的对象/数组（初步分类）

- **外部 API 快照**：`src/components/data-table/createTableState.ts` 的 sorting / filters / visibility / pagination；`rowSelection` 已额外使用 `createProjection` 做按行分片。
- **不可变历史/日志**：`src/components/toast/state/store.ts` 的 history。
- **整体替换的小对象**：Tooltip `slideOffset`、Toast swipe `offset`、`ScrollMetrics`。
- **不可变集合快照**：`src/components/message-scroller/message-scroller.visibility.ts` 的 `visibleMessageIds`（带元素级 `equals`）。
- **小型注册/顺序表**：Tabs `triggerOrder`、Questionnaire 的 answers/registry 等。
- **瞬时编辑快照**：Combobox 的 `editing` / `activeOverride`。

这些不是“确定错误”，后续应以 profile 和实际扇出为依据决定是否迁移。

## 3. 审计清单

### Phase 1：建立证据

1. 给对象/数组 signal 建立清单：文件、类型、写入方式（整体替换/原地修改）、主要读取方。
2. 搜索原地修改 signal 嵌套值的风险代码（`state().foo = ...`、`state().push(...)`）；这是真 bug，优先于 store 选型。
3. 对高频组件做扇出计数或 profiling：一次字段变化触发多少订阅者重跑。
4. 记录公共 API 约束：哪些对象必须保持普通对象/数组（回调、序列化、外部表格状态）。

### Phase 2：只迁移有证据的热点

候选（不作为结论）：

- Questionnaire answers/registry：若答案数量增长后出现整表重跑，考虑按 id 分片 projection/store。
- data-table 状态切片：只有确认外部 API 能接受普通快照时，才考虑内部 store + 外部转换。
- 其他 profile 显示“单字段变化导致 O(n) 重跑”的对象/数组状态。

迁移原则：

- 公共 API 不变；对外仍返回普通对象/数组，内部可用 store + projection。
- 先补扇出/行为回归测试，再迁移；每一步跑 `test:coverage` 与 `check:branches`。
- 不用 store 替换小对象/短数组，不为“统一写法”制造 proxy 成本。

### Phase 3：文档与守卫

- 在 `docs/architecture.md` 固化 signal/store 选择矩阵。
- 如出现常见误用，增加静态检查或代码审查清单。
- 更新相关 `DESIGN.md` 中的状态说明。

## 4. 验收标准

- 公共 API、SSR/hydration、a11y 行为不变。
- 有 profile 或扇出计数证明迁移收益，或至少证明无回归。
- `bun run check`、`bun run test:coverage`、`bun run check:branches`、`bun run build`、`bun run check:build` 全绿。
- 不引入无证据的大规模机械替换。

## 5. 非目标

- 不把所有对象/数组 signal 机械迁移为 store。
- 不为了追求“状态原语统一”破坏受控/非受控 API 的普通对象语义。
- 不在本次迁移 PR 中做该审计，避免扩大合并风险。
