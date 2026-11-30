# Slider 组件设计方案（SRP）

> 状态：**已实现**
> 移植目标：**base-ui**（`Slider` 多 thumb、受控/非受控、键盘与 RTL）
> 关联代码：`src/components/slider/`

## 1. 背景与约束

- 手写实现，不引入 base-ui / radix / kobalte。
- 支持单值与多 thumb（range）：内部统一用 `number[]`，对外按传入类型还原为 `number | number[]`。
- 拖拽与键盘都走同一个 `updateValue` 入口，保证 snap/clamp/回调语义一致。

## 2. SRP 分工

| 关注点     | 归属文件                                                                              | 职责                                                                                     |
| ---------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 类型契约   | `Slider/Slider.types.ts` 等                                                           | 单值/多值泛型、props                                                                     |
| 状态源     | `Slider/Slider.context.ts`                                                            | values/min/max/step/orientation/dir/disabled、activeThumbIndex、`updateValue`、track ref |
| 状态算法   | `Slider/useSlider.ts`                                                                 | 受控/非受控、`toArray/toExternal`、snap（按 step 小数位）与 clamp、`ChangeEventDetails`  |
| 拖拽/点击  | `SliderControl/useSliderControl.ts`                                                   | pointer 换算位置 → 选最近的 thumb → 更新值                                               |
| thumb 键盘 | `SliderThumb/useSliderThumb.tsx`                                                      | 方向键/Shift+方向键/PageUp/PageDown/Home/End，RTL/vertical 映射                          |
| 指示条     | `SliderIndicator/useSliderIndicator.ts`                                               | 从 values 计算高亮区间百分比                                                             |
| 渲染       | `Slider/Slider.tsx`、`SliderControl`、`SliderTrack`、`SliderThumb`、`SliderIndicator` | DOM/ARIA/样式                                                                            |

## 3. 数值模型

```
snap(raw)   = round((raw - min) / step) * step + min
fixed       = toFixed(stepDecimals)     // step=0.05 → 2 位，避免浮点尾巴
clamped     = min(max, max(min, fixed))
```

- `stepDecimals` 从 `step` 的字符串推导，保证 0.1/0.05 这类小数步长不出现 `0.30000000000000004`。
- thumb 位置用 `--position: <pct>%` + `translate(-50%)`，主轴/交叉轴都靠 CSS 变量，不写死像素。
- `values` 与 `activeThumbIndex` 分开：拖拽中的 thumb 索引只影响样式与后续事件来源。

## 4. 键盘（ARIA slider）

| 键                | 行为                                                          |
| ----------------- | ------------------------------------------------------------- |
| 方向键            | ±1 step；`Shift` 时 ±10 step；vertical 用上下、RTL 下左右反向 |
| PageUp / PageDown | ±10 step                                                      |
| Home / End        | min / max                                                     |

每个 thumb `role="slider"` + `aria-valuemin/valuemax/valuenow/aria-orientation`；
disabled 时 `tabindex=-1`。

## 5. 关键决策

1. **`ChangeEventDetails` 统一**：拖拽与键盘的 reason 分别是 `"drag"`/`"keyboard"`，
   调用方可在 `onValueChange` 里 `cancel()` 否决。
2. **多值 update 保序**：`updateValue(index, value)` 只替换对应下标，不重排。
3. **用户事件组合**：control 的 pointer 事件、thumb 的 keydown/focus 都先跑用户回调。
4. **track ref 由 `SliderTrack` 注入**：拖拽换算百分比需要 track 尺寸，避免用全局查询。

## 6. 测试

测试位于 `tests/components/slider/`：

- 受控/非受控、单值/多值、snap 与 clamp、小数步长精度；
- 拖拽（pointer 换算、最近 thumb）、键盘（含 RTL/vertical/Shift/Page）；
- disabled、ARIA 与 `data-*` 状态；
- `onValueChange` 的 cancel 语义。
