# Select

下拉选择。与 shadcn 的用法一致；浮层定位统一用 `side`/`align`，默认通过 `alignItemWithTrigger` 启用“选中项对齐”模型。

```tsx
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@neut/ui";

<Select
  defaultValue="solid"
  onValueChange={(value, details) => {
    if (!confirm(`选择 ${value}?`)) details.cancel();
  }}
>
    <SelectTrigger class="w-48">
        <SelectValue placeholder="选择框架" />
    </SelectTrigger>
    <SelectContent side="bottom" align="start">
        <SelectItem value="solid">Solid</SelectItem>
        <SelectItem value="react">React</SelectItem>
        <SelectItem value="vue">Vue</SelectItem>
    </SelectContent>
</Select>;
```

## 根 props

| Prop | 类型 | 说明 |
| :--- | :--- | :--- |
| `value` | `T \| null` | 受控值；`null` 表示受控空值，`undefined` 表示非受控 |
| `defaultValue` | `T` | 非受控初始值 |
| `onValueChange` | `(value: T, details: SelectValueChangeDetails) => void` | 选择变化；`details.cancel()` 可拒绝本次提交（值不变、面板不关闭） |
| `open` / `defaultOpen` | `boolean` | 受控/非受控开合 |
| `onOpenChange` | `(open: boolean, details: SelectOpenChangeDetails) => void` | 开合变化；`details.reason` 为 `trigger-press` / `item-press` / `escape-key` / `outside-press` / `tab-key`，`cancel()` 可拒绝 |
| `disabled` | `boolean` | 禁用 |
| `lockScroll` | `boolean`（默认 true） | 打开时锁页面滚动 |
| `items` | `SelectItemMeta<T>[]` | 已选项 label 表；选项未挂载（`deferItems`）时 `SelectValue` 仍能显示 label |

## 子部件

| 部件 | 说明 |
| :--- | :--- |
| `SelectTrigger` | 默认渲染 `Button`（`variant="outline"`）；`role="combobox"`，带 ChevronDown |
| `SelectValue` | 展示当前 label；`placeholder` |
| `SelectContent` | `side`/`align`（默认 `"bottom"`/`"start"`）、`sideOffset`/`alignOffset`、`alignItemWithTrigger`（默认 `true`）、`collisionPadding`、`deferItems`（首次打开才挂载选项，适合上百项的场景）；`role="listbox"` |
| `SelectItem` | `value`、`label`、`disabled`；`role="option"` |
| `SelectGroup` / `SelectLabel` / `SelectSeparator` | 分组与分隔 |

## 定位模型

`SelectContent` 的定位 props 与 Popover / Dropdown / Tooltip 保持一致：

```tsx
<SelectContent side="top" align="start">
    …
</SelectContent>

// 关闭“选中项对齐”，退化成普通贴边下拉
<SelectContent side="bottom" align="start" alignItemWithTrigger={false}>
    …
</SelectContent>
```

- **`alignItemWithTrigger`（默认 `true`）**
  - 有选中值时：让选中项本身盖在 trigger 上，避免长列表里“面板打开了但选中项在屏幕外”；
    此时 `side` / `align` / `sideOffset` / `alignOffset` 不生效。
  - 没有选中值时：按 `side` / `align` 贴 trigger 摆放。
- **`alignItemWithTrigger={false}`**：始终按 `side` / `align` 贴边摆放，和 Popover / Dropdown 完全一致。
- 默认 `side="bottom"`、`align="start"`、`sideOffset={4}`、`alignOffset={0}`。
- 渲染元素上会写 `data-side` / `data-align` / `data-placement`；进入选中项对齐时
  `data-side="none"`（与 Base UI 一致）。
- `placement` 是**已弃用**的兼容参数，仍可继续使用，并会推导出对应的
  `data-side`/`data-align`；新代码请直接用 `side`/`align`，1.0 会移除。

> 当前只根据“是否有选中值”切换模式；Base UI 那套“触摸打开 / 视口空间不足时自动回退到
> side/align”尚未实现。

## 行为细节

- `SelectTrigger` 的点击/键盘由 `useSelectTrigger` 处理，`aria-controls` 指向打开时的 listbox。
- `SelectContent` 关闭态：传入 `items` 且未传 `deferItems` 时会卸载 Portal（label 从 `items` 读取）；
  未传 `items` 时保留常驻以维持选项注册与初始 label；`deferItems` 时首次打开才挂载选项，
  之后常驻并用 `visibility` 隐藏。
- 高亮项以 presence 形式输出 `data-highlighted`（样式使用 `data-highlighted:bg-accent` 等语义 token）；`aria-selected` 表示已选中，与高亮（焦点位置）是两个独立状态。
- 键盘：`ArrowUp`/`ArrowDown` 移动高亮，`Enter`/`Space` 选择，`Escape` 关闭，`Tab` 关闭。
- 点击外部在捕获阶段监听，但**不** `stopPropagation`：外部点击仍会到达真实目标；需要阻断的调用方自行处理。
