# 快速上手

## 构建产物与开发期诊断

当前只发布**单份 production 产物**。`import.meta.env.DEV` 守卫的开发期检查（例如
`<Image>` 的非法用法报错、icon-only `<Button>` 缺少 `aria-label` 的提醒、`logger.hot`
节流警告）在构建时被静态裁掉，**不会在生产环境执行**。

这些诊断只在仓库源码 / 测试中运行，不再提供 `dist/dev` 或 `development` export
条件。样式统一使用 `@neut/ui/ui.css`。当前版本暂不提供 SSR 产物。

## 环境要求

- SolidJS `^2.0.4`（`solid-js` + `@solidjs/web`）
- Tailwind CSS v4（`tailwindcss` + `@tailwindcss/vite`）
- Vite（示例使用 `@solidjs/vite-plugin`）

Neut 的 peer dependencies（见 [package.json](../package.json)）：

| 依赖 | 版本 | 用途 |
| :--- | :--- | :--- |
| `solid-js` | `^2.0.4` | 运行时 |
| `@solidjs/web` | `^2.0.4` | DOM runtime / JSX |
| `class-variance-authority` | `^0.7.1` | 组件变体 |
| `@lucide/solid` | `^1.86.0` | 内置图标 |
| `cn` | `^0.5.2` | 类名合并（`~/utils` 直接 re-export `cn`） |

`tailwindcss` 不在 `peerDependencies` 里，但样式产物依赖它，必须安装。

## 安装

```bash
bun i @neut/ui solid-js @solidjs/web class-variance-authority @lucide/solid cn
bun i -D tailwindcss @tailwindcss/vite @solidjs/vite-plugin vite
```

## 配置 Vite 与 Tailwind

```ts
// vite.config.ts
import { defineConfig } from "vite";
import solidPlugin from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [solidPlugin(), tailwindcss()],
});
```

在应用入口样式里按顺序引入：

```css
/* src/index.css */
@import "tailwindcss";
@import "@neut/ui/ui.css";
```

`@neut/ui/ui.css` 已包含：

- 设计 token（`:root` / `[data-theme="dark"]`）
- `@theme inline` 的颜色、圆角、动画映射
- 进出场动画（`animate-in` / `animate-out`、`fade-*`、`zoom-*`、`slide-*` 等）
- `scroll-fade`、`no-scrollbar`、`shimmer` 等工具类
- `i18n-font.css` 里的 `data-lang` 字体与行高规则

> 不再需要单独引入 `toast.css` / `animate.css`。当前只有 `src/styles/index.css` 一个样式入口，
> 它引入了 `animate.css`、`effects.css`、`i18n-font.css`；构建后统一输出为 `dist/ui.css`，安装包通过 `@neut/ui/ui.css` 导出。

`ui.css` 是全部组件样式的合并产物，无法按组件做 CSS tree-shaking；只需要少数组件时，
优先走[方式一：复制源码](#方式一复制源码)并只引入 `src/styles/index.css`。

## 主题 token

颜色 token 以 CSS 变量暴露，默认是中性色。按需在 `:root` 覆盖，例如：

```css
:root {
    --background: oklch(1 0 0);
    --foreground: oklch(0.145 0 0);
    --primary: oklch(0.205 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.922 0 0);
    --radius: 0.625rem;
}
```

完整 token（见 [src/styles/index.css](../src/styles/index.css)）：

| 分组 | Token |
| :--- | :--- |
| 基础 | `--background` / `--foreground` / `--border` / `--input` / `--ring` |
| 表面 | `--card` / `--card-foreground` / `--popover` / `--popover-foreground` |
| 强调 | `--primary` / `--primary-foreground` / `--secondary` / `--secondary-foreground` / `--accent` / `--accent-foreground` / `--muted` / `--muted-foreground` |
| 状态 | `--success` / `--warning` / `--info` / `--destructive` 及各自的 `*-foreground`（`@theme inline` 映射为 `text-success` / `bg-warning/10` 等类名） |
| 图表 | `--chart-1` … `--chart-5` |
| 侧边栏 | `--sidebar` / `--sidebar-foreground` / `--sidebar-primary` / `--sidebar-primary-foreground` / `--sidebar-accent` / `--sidebar-accent-foreground` / `--sidebar-border` / `--sidebar-ring` |
| 圆角 | `--radius`（并派生 `--radius-sm` … `--radius-4xl`） |

### 覆盖顺序与全局样式共存

`ui.css` 里的 token 与全局规则编译在 `@layer base` 中。未分层的自定义 CSS 天然优先于任何 layer，
因此把主题覆盖写在 `@layer` 之外即可（即使写在 `@import` 之前也生效）；如果项目也把覆盖写进
`@layer base`，必须放在 `@import "@neut/ui/ui.css";` **之后**。推荐顺序：

```css
@import "tailwindcss";
@import "@neut/ui/ui.css";

:root {
    --primary: oklch(0.55 0.2 250);
    --primary-foreground: oklch(0.985 0 0);
}

[data-theme="dark"] {
    --primary: oklch(0.75 0.15 250);
}
```

`ui.css` 还包含少量全局规则：`html { overscroll-behavior-y: none }`、`::selection`、
`a:active` / `button:active` 的透明度、`* { border-color }`，以及 `data-lang` 的字体/行高规则。
与既有设计系统共存时，可以在自己的样式表里覆盖这些规则；组件自身状态样式走 `data-*` 变体，
不依赖 `.dark` class，主题切换只影响 token。

## 暗色模式

暗色主题用 **`data-theme="dark"`** 选择器，不是 `.dark` class：

```html
<html data-theme="dark">
```

组件内部的状态样式使用 `data-*` 变体（如 `data-open:`、`data-highlighted:`、`data-disabled:`），
与主题切换互不影响。

## 移动端安全区

在 `<meta name="viewport">` 中启用 `viewport-fit=cover`：

```html
<meta
    name="viewport"
    content="width=device-width, initial-scale=1, viewport-fit=cover"
/>
```

`dist/ui.css` 提供四个安全区工具类，对应 `env(safe-area-inset-*)`：

| 类名 | 作用 |
| :--- | :--- |
| `pt-safe` | `padding-top: env(safe-area-inset-top)` |
| `pb-safe` | `padding-bottom: env(safe-area-inset-bottom)` |
| `pl-safe` | `padding-left: env(safe-area-inset-left)` |
| `pr-safe` | `padding-right: env(safe-area-inset-right)` |

Drawer / Sheet / Toast 已默认使用；自定义固定底栏、顶栏或全屏面板直接加类即可：

```html
<footer class="pb-safe">…</footer>
```

## 移动端触控目标

`dist/ui.css` 内置 `@media (pointer: coarse)` 规则，触摸设备上：

- Button 保留尺寸层级：xs 36 / sm 40 / md 44 / lg 48；小于 44 的档位用 `::after` 把命中区补到 44；
- Toggle / TabsTrigger / 菜单项 / 下拉选项 / PaginationLink 最小 44×44；
- Checkbox / Radio 视觉尺寸 16 → 20；Switch md 44×26 / sm 40×24（thumb 22/20）；Slider thumb 12 → 20、轨道 4 → 6；
- 这些控件同时用 `::after` 保留约 44×44 的命中区；
- Calendar 单元格从 28px 提到 36px；
- Resizable 手柄的命中区从 4px 提到 12px。

鼠标/触控板环境不受影响。

## 多语言字体（可选）

`src/styles/i18n-font.css` 按 `data-lang` 设置 `font-family` 与行高系数。取值：

`en`、`fr`、`de`、`ru`、`zh-hans`、`zh-hant`、`ja`、`ko`、`hi`、`bn`、`th`、`ar`、`fa`、`he`。

手动设置：

```html
<html lang="zh-CN" data-lang="zh-hans">
```

或用 `useFontLoader` 自动加载 Google Fonts 并写入 `data-lang`：

```tsx
import { useFontLoader } from "@neut/ui";

function App() {
    useFontLoader({ langs: ["zh-hans", "en"] });
    return <main>…</main>;
}
```

注意：

- 只写第一个合法语言到 `data-lang`（决定字体与行高），其余语言用于预加载。
- `targetRef` 可把 `data-lang` 写到局部元素；卸载时会恢复原值。
- `apply: false` 只预加载字体，不改 DOM。
- 该 hook 直接向 `document.head` 插入 Google Fonts `<link>`；离线/内网环境请改用自托管字体与手写 `data-lang`。

## 方式一：复制源码

1. 复制 `src/components/<name>/`。
2. 复制共享依赖：
   - `src/utils/`（`cn`、`mergeRefs`、`callEventHandler` 等）
   - `src/types/`（`BaseProps`、`PolymorphicProps`）
   - `src/hooks/`（`useScrollLock`、`useScrollEdges` 等，组件实际 import 到的 hook）
   - `packages/positioner/src/`（仅浮层组件需要；把 `@neut/positioner` 映射到该目录，发布包已内置）
3. 配置 `~/*` 别名：

```ts
// vite.config.ts
resolve: { alias: { "~": path.resolve(__dirname, "./src") } }
```

```json
// tsconfig.json
"paths": { "~/*": ["./src/*"] }
```

4. 把该组件的样式依赖（`data-slot`、Tailwind 类）一起复制；不要只复制 `.tsx`。
5. 引入样式：复制 `src/styles/` 并在入口 `@import "./styles/index.css"`，或改用
   `@import "@neut/ui/ui.css"`。缺少 token/动画工具类时组件仍能渲染，
   但主题色、圆角与进出场动效会缺失。

组件各有独立入口，可以单独使用；少数组件内部会复用其他组件（例如 `AlertDialog` 复用 `Dialog` 的内部实现），复制源码时把被复用的组件一起复制即可，不需要带上无关组件。

## 方式二：从 `@neut/ui` 导入

```tsx
import { Button, Card, CardContent, CardHeader, CardTitle } from "@neut/ui";

export function Demo() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Hello</CardTitle>
            </CardHeader>
            <CardContent>
                <Button>Click me</Button>
            </CardContent>
        </Card>
    );
}
```

## 下一步

- [组件目录](./components.md)：按类别查找组件与子部件
- [架构说明](./architecture.md)：受控/非受控、事件详情与多态
- [定位器](./positioner.md)：浮层定位与虚拟锚点

## 从 0.1.x 升级注意

0.1.3 修正了若干受控/空值语义与浮层行为，升级时请核对：

- **DatePicker / Select 的 `null` 语义**：`null` 表示受控空值，`undefined` 表示非受控。
  `DatePicker` 的 `value` / `defaultValue` / `onValueChange` 已改为 `Date | null`，`formatDate` 第二参可拿到 `localeCode`。
  旧代码用 `value={maybeUndefined}` 表达“受控但暂时无值”时，需要改成 `value={value ?? null}`，否则会被当作非受控。
- **Toast 历史与 store**：`getHistory()` 返回已移除 toast 的历史（新 → 旧，最多 20 条），当前列表用 `getToasts()`；
  清空历史用 `clearHistory()`（等价于导出的 `clearToastHistory()`）。SSR/多实例场景请用 `createToastStore()`。
- **事件回调第二参**：Select / TimePicker / Dialog 等 `onXxxChange` 的第二参为 `ChangeEventDetails`（`reason` / `event` / `cancel()`）；
  JS 调用通常向后兼容，但 TypeScript 类型与文档需同步，详见[组件目录](./components.md)。
- **模态背景 inert**：Dialog / AlertDialog / Sheet（退场结束释放）以及模态的 Drawer / Popover（`open=false` 关闭起点释放）打开期间会把浮层之外的宿主内容设为 `inert`；嵌套模态用引用计数，浮层与 Toast 的 Portal 不受影响。详见 [Hooks](./hooks.md)。
