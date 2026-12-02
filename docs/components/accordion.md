# Accordion

折叠面板：受控/非受控的展开值数组、单选/多选、横向/纵向键盘导航。

```tsx
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@neut/ui";

<Accordion defaultValue={["shipping"]} multiple>
    <AccordionItem value="shipping">
        <AccordionTrigger>配送方式</AccordionTrigger>
        <AccordionContent>工作日 24 小时内发货。</AccordionContent>
    </AccordionItem>
    <AccordionItem value="return">
        <AccordionTrigger>退换货</AccordionTrigger>
        <AccordionContent>支持 7 天无理由退换。</AccordionContent>
    </AccordionItem>
</Accordion>;
```

## Accordion props

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `value` | `AccordionValue[]` | — | 受控展开值；传了即受控 |
| `defaultValue` | `AccordionValue[]` | `[]` | 非受控初始值 |
| `onValueChange` | `(value: AccordionValue[]) => void` | — | 展开集合变化（受控/非受控都会触发） |
| `multiple` | `boolean` | `false` | 允许同时展开多项；`false` 时打开新项会收起其它项 |
| `disabled` | `boolean` | `false` | 禁用全部条目 |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | 布局与键盘方向（见下） |
| `loopFocus` | `boolean` | `true` | 方向键在首尾是否循环 |
| `keepMounted` | `boolean` | `false` | 关闭时仍保留内容 DOM（做搜索/表单持久化时有用） |
| `hiddenUntilFound` | `boolean` | `false` | 关闭时用 `hidden="until-found"` 隐藏，浏览器页内搜索可命中并自动展开 |
| `dir` | `"ltr" \| "rtl" \| "auto"` | 继承 | 书写方向 |
| `class` | `JSX.ClassValue` | — | 追加到根 `section` |

`AccordionValue` 为 `string | number`。

## 子部件

| 部件 | 说明 |
| :--- | :--- |
| `AccordionItem` | `value`（省略时用内部生成的 id）、`onOpenChange(open)`、`disabled`；渲染 `data-slot="accordion-item"` |
| `AccordionTrigger` | `h3 > button`，按钮带 `data-slot="accordion-trigger"`、`aria-expanded`、`aria-controls`；点击切换，也接受 `onClick`（用户先执行，`preventDefault()` 可阻止切换） |
| `AccordionContent` | `keepMounted` / `hiddenUntilFound` 可按条目覆盖根默认值；关闭时保留高度动画所需的一帧在场 |

## 键盘

- 焦点在某个 Trigger 上时（roving focus）：
  - `orientation="vertical"`：`ArrowUp` / `ArrowDown` 移动，`Home` / `End` 到首尾；
  - `orientation="horizontal"`：左右键同理（不再响应上下键）。
- `loopFocus` 决定首尾是否环绕；禁用条目会被跳过。
- 键盘导航的 `preventDefault` 会阻断页面滚动；根节点 `onKeyDown` 先跑用户回调，用户
  `preventDefault()` 后内部导航不再接管。

## 无障碍

- 根是 `section`，带 `data-orientation`；条目内容用 `role="region"` + `aria-labelledby` 关联标题。
- Trigger 是原生 `button`（禁用时用 `disabled`），展开态通过 `data-open` / `aria-expanded` 表达。
- `hiddenUntilFound` 依赖浏览器对 `hidden="until-found"` 的支持；不支持的环境退化为普通隐藏。

## 相关

- 组件实现与 SRP 分工见 [Accordion 源码目录](../../src/components/accordion/)。
