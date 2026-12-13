# Select 组件设计方案

> 状态:**P1 完成**(受控/非受控、键盘、ARIA、选中项对齐、滚动锁定)
> 移植目标:Base UI `Select` + shadcn 的样式与 `data-slot`
> 关联代码:`src/components/select/`

## 1. 结构

```
Select                 # 根:value/open/disabled + 选项注册表 + context
├── SelectTrigger      # 默认 Button;role=combobox;ChevronDown
├── SelectValue        # 已选项 label / placeholder
└── SelectContent      # Portal;外层定位 + 内层 listbox(items 模式关闭卸载)
    ├── SelectItem     # role=option
    └── SelectGroup / Label / Separator
```

## 2. SRP 分工

| 关注点                       | 文件                                                               |
| ---------------------------- | ------------------------------------------------------------------ |
| 类型契约                     | `Select/Select.types.ts`                                           |
| 根状态与选项注册表           | `Select/Select.tsx`                                                |
| context + `useSelectContext` | `Select/Select.context.ts`                                         |
| Trigger 交互                 | `SelectTrigger/useSelectTrigger.ts`                                |
| 浮层定位/可见性/关闭         | `SelectContent/useSelectContent.ts`、`SelectContent.utils.ts`      |
| 键盘/typeahead               | `SelectContent/useSelectKeyboard.ts`                               |
| 高亮项滚动                   | `SelectContent/useSelectScrollActive.ts`                           |
| 选项交互                     | `SelectItem/useSelectItem.ts`                                      |
| 展示部件                     | `SelectValue/`、`SelectGroup/`、`SelectLabel/`、`SelectSeparator/` |

## 3. 值模型

- `value === undefined` = 非受控；`null` = 受控清空。
- 每个 `SelectItem` 在首帧 effect 里登记 `{ value, label, disabled }`，卸载时在
  `onSettled` 的 teardown 里注销；注册时同时写入 label 缓存（卸载后仍保留最近一次 label）。
- 登记/更新走 `upsertItem`：同 value 已存在时**就地写 label/disabled 叶子**，不
  remove+push。后者会让 store 里出现"字段等价的新对象"，读取该选项的部件全部重跑
  （Solid 2 报 `IMMUTABLE_UPDATE_IN_STORE`）。只有 value 变化才注销旧项、登记新项。
  `SelectValue` 取 label 的顺序：已注册项 → 根组件的 `items` 表 → label 缓存，
  都取不到才回退 value。
- 传了 `items` 标签表时，`SelectContent` 关闭态卸载整个 Portal，`SelectValue`
  仍能从 `items` / label 缓存读取 label，positioner 的 autoUpdate 也随浮动节点卸载而解绑。
- 没传 `items` 或显式 `deferItems` 时，Portal 常驻挂载，关闭时用
  `visibility/pointer-events` 隐藏，保证已经注册的选项 label 不丢；此时
  `createPositioner` 的 `autoUpdate` 传 `() => ctx.open()`，关闭态停掉祖先/窗口监听，
  打开时重新挂载并调用 `update()`。
- 选项本身可选延迟挂载：`<SelectContent deferItems>` 首次打开时才渲染 `children`，
  之后保持挂载。用于年份这类上百项、且页面上会同时存在多个实例的场景，避免
  初始渲染与每次开合都重建/测量大量节点。
  关闭态**不做空闲预热**：多个年份下拉的预热会集中在同一个计时器里注册上千个
  option，Solid flush 与投影计算会阻塞主线程并触发 `setTimeout handler took 100ms+`
  告警；工作应等到用户真正打开下拉时再做。
- `onValueChange` 只回调值，没有事件详情（与 Combobox 不同）。

## 4. 定位：side/align + 选中项对齐

- 公共 API 与其他浮层统一：`side` / `align` / `sideOffset` / `alignOffset`，
  默认 `bottom` / `start` / `4` / `0`。
- `alignItemWithTrigger`（默认 `true`）：
  - 有选中值时进入“选中项对齐”——计算选中项在列表中的 offsetTop，让该项盖在 trigger 上；
    此时 `side`/`align`/`offset` 不生效。
  - 未选中时：按 `side`/`align` 贴 trigger。
- `alignItemWithTrigger={false}` 时始终走普通贴边下拉，与 Popover/Dropdown 一致。
- `placement` 只作为 1.0 前的兼容别名；内部仍由 positioner 的 `placement` 表达最终结果，
  渲染元素上通过 `data-side` / `data-align` / `data-placement` 暴露；对齐模式下
  `data-side="none"`（对齐 Base UI）。
- 管线：选中项对齐走 `matchWidth → itemAlign → shift(crossAxis) → hide`；
  普通贴边走 `offset → flip → shift → matchWidth → size → hide`，最后都接
  `containingBlockOffset`。

## 5. 交互与无障碍

- Trigger：`role="combobox"`、`aria-haspopup="listbox"`、`aria-expanded`、`aria-controls`。
- Content：`role="listbox"`；键盘事件挂在 document 上（打开时），不抢焦点：
  ↑↓ 移动 `activeValue`，Enter/Space 选择，Escape 关闭，Tab 关闭。
- `SelectItem`：`role="option"`、`aria-selected`、`aria-disabled`、`data-value`；
  高亮用样式类（未使用 `aria-activedescendant`，这是与菜单/时间列不同的地方）。
- 点击外部在**捕获阶段**监听并关闭，但不 `stopPropagation`：外部点击必须继续到达真实目标。
- `lockScroll` 默认 true；放行 `[data-slot="select-content"]` 内部滚动。

## 6. 后续

- 与菜单统一高亮模型（`aria-activedescendant`），并补 typeahead。
- `SelectContent` 的进退场动画（当前只有入场）。
- 分组 label 与 `aria-labelledby` 的显式关联。
