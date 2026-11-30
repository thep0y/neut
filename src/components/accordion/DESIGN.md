# Accordion 组件设计方案（SRP）

> 状态：**已实现**
> 参考：shadcn/ui 的 `Accordion` + `hidden="until-found"` 语义
> 关联代码：`src/components/accordion/`

## 1. 背景与约束

- 手写实现，不引入 base-ui / radix / kobalte 运行时。
- 受控/非受控双模式，值是 `AccordionValue[]`；`multiple` 控制单选/多选。
- 内容展开/收起带高度动画；关闭时默认保留一帧挂载再把 DOM 移除。

## 2. SRP 分工

| 关注点    | 归属文件                                                                  | 职责                                                                                                                    |
| --------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 类型契约  | `Accordion/Accordion.types.ts`、`AccordionItem/AccordionItem.types.ts` 等 | props/context 形状                                                                                                      |
| 根状态    | `Accordion/Accordion.context.tsx`                                         | 受控/非受控展开集合、`isOpen`/`toggle`、`multiple` 语义、`orientation`/`disabled`/`keepMounted`/`hiddenUntilFound` 下发 |
| item 状态 | `AccordionItem/AccordionItem.context.tsx`                                 | 单条目的 value/id/open/onOpenChange/disabled 派生                                                                       |
| 键盘导航  | `Accordion/useAccordion.ts`                                               | 方向键（按 orientation）、Home/End、loopFocus、跳过 disabled                                                            |
| 根渲染    | `Accordion/Accordion.tsx`                                                 | `section` + Provider + 根 `onKeyDown`（先用户后内部）                                                                   |
| 触发器    | `AccordionTrigger/AccordionTrigger.tsx`                                   | `h3 > button`、`aria-expanded/controls`、点击切换                                                                       |
| 内容区    | `AccordionContent/AccordionContent.tsx`                                   | 高度动画、`keepMounted`/`hiddenUntilFound`、mounted 派生                                                                |
| 样式      | `*.styles.ts`                                                             | 与逻辑解耦                                                                                                              |

## 3. 状态管理

- 受控判定：`props.value` 存在即受控——只计算 next 并回调 `onValueChange`，不改内部 store。
- 非受控用 `createStore` 按 `String(value)` 存 key，`isOpen(value)` 只订阅该 key（O(1) 细粒度）。
- 单选：打开新项时清空其它 key；多选：只切换当前 key。
- `defaultValue` 只取一次快照（`untrack`），之后 prop 变化不重置用户操作。

## 4. 内容区在场模型

```
mounted = open() || keepContent() || (上一帧 mounted && !animationDone)
```

- `keepMounted`：关闭时仍保留 DOM；
- `hiddenUntilFound`：关闭时写 `hidden="until-found"`，浏览器页内搜索可命中并自动展开；
- 两者都可被条目级 props 覆盖根默认值；
- 用 memo 派生而不是 effect 回写，避免 `EFFECT_RELAY_TEAR`。

## 5. 键盘与 ARIA

- `orientation="vertical"`：上下键；`"horizontal"`：左右键；Home/End 到首尾；
  `loopFocus` 决定首尾环绕；禁用条目跳过。
- 根 `onKeyDown` 先 `callEventHandler(user)`，用户 `preventDefault()` 后内部导航不接管。
- `AccordionTrigger` 的 button 带 `data-slot="accordion-trigger"`、`aria-expanded`、`aria-controls`；
  内容区 `role="region"` + `aria-labelledby`。

## 6. 关键决策

1. **`hidden="until-found"` 手写属性**：Solid 会把字符串值归一成布尔属性，必须用
   `setAttribute` 才能保留 `until-found`。
2. **条目 value 可省略**：省略时用内部生成的 id，配合 `defaultValue`/`value` 的场景仍可用。
3. **React 的 Accordion 默认 `multiple=false`**：本实现同样默认单选，与 shadcn 不同处已在
   docs/components/accordion.md 说明（`multiple` 显式开启）。

## 7. 测试

测试位于 `tests/components/accordion/`：

- 受控/非受控、单选/多选、`onValueChange` 参数；
- 键盘导航（orientation/loop/Home/End/disabled 跳过/用户 preventDefault）；
- 内容区动画期间保留挂载、`keepMounted`/`hiddenUntilFound` 覆盖；
- ARIA、`data-slot`、trigger 用户 `onClick` 与内部切换的共存。
