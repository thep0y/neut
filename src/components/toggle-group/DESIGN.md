# ToggleGroup 组件设计方案（SRP）

> 状态：**已实现**
> 移植目标：**base-ui**（`ToggleGroup` 单选/多选、roving focus、RTL 方向）
> 关联代码：`src/components/toggle-group/`

## 1. 背景与约束

- 手写实现，不引入 base-ui / radix / kobalte。
- 单选（`multiple=false`，值是标量）与多选（`multiple=true`，值是数组）共用一套内部状态。
- 键盘导航复用 `~/utils/roving-navigation`（与 Tabs 同一份算法）。

## 2. SRP 分工

| 关注点   | 归属文件                                                                       | 职责                                                                            |
| -------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| 类型契约 | `ToggleGroup/ToggleGroup.types.ts`、`ToggleGroupItem/ToggleGroupItem.types.ts` | 单选/多选联合类型、值类型泛型                                                   |
| 状态源   | `ToggleGroup/ToggleGroup.context.ts`（`createToggleGroupState`）               | 受控/非受控值、高亮值、item 注册表、单选/多选切换语义、`onValueChange` 签名分流 |
| 键盘     | `ToggleGroup/useToggleGroupKeyboard.ts`                                        | 接 `createRovingNavigation`，补"整组 disabled 不接管"与 computed direction      |
| 事件详情 | `ToggleGroup/create-change-event-details.ts`                                   | 独立的 `ChangeEventDetails` 类型与工厂                                          |
| 根渲染   | `ToggleGroup/ToggleGroup.tsx`                                                  | Provider + 根 DOM + `onKeyDown`                                                 |
| 条目     | `ToggleGroupItem/ToggleGroupItem.tsx`                                          | `role`（radio/button）、`aria-checked/pressed`、点击选中                        |
| 样式     | `ToggleGroupItem.styles.ts`                                                    | cva 变体                                                                        |

## 3. 状态模型

- 外部值可能是标量（单选）或数组（多选），内部统一规范化成 `TValue[]`；
  回调时按 `multiple` 还原成对应签名。
- 值比较用 `===`/`includes`，string 与 number 都支持（值类型由泛型决定）。
- 受控判定：`props.value !== undefined`；否则内部 signal。
- 整组 disabled 时所有 item disabled，键盘不接管。

## 4. 键盘与 ARIA

- roving focus：方向键按 orientation 移动，Home/End 到首尾，`loopFocus` 控制环绕；
  方向识别用 `event.currentTarget` 的 computed direction，祖先 `dir="rtl"` 也能生效。
- 单选 item `role="radio"` + `aria-checked`，多选 item `role="button"` + `aria-pressed`；
  根 `role="group"` + `aria-orientation`。
- 用户 `onKeyDown` 先执行，`preventDefault()` 后内部导航不接管。

## 5. 关键决策

1. **单一状态源用工厂函数**：`createToggleGroupState` 返回全 accessor 的 context，
   根组件只做 Provider 组装，便于独立测试。
2. **类型从 props 派生回调签名**：`SingleChangeHandler`/`MultipleChangeHandler` 取自 props 类型，
   避免类型与实现两处维护。
3. **高亮与选中分离**：roving 只移动高亮，选中只发生在点击/Enter/Space（与 Tabs 一致）。

## 6. 测试

测试位于 `tests/components/toggle-group/`：

- 单选/多选受控与非受控、`onValueChange` 参数形态；
- 键盘导航、loop、RTL、整组 disabled；
- `role`/`aria-checked`/`aria-pressed` 与 `data-state`；
- 用户事件与内部行为共存。
