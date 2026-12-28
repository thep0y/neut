# 架构说明

本文记录跨组件的统一约定。实现细节与取舍写在组件目录的 `DESIGN.md`。

## 1. 目标与非目标

**目标**

- 用 SolidJS 从零实现 shadcn/ui 的组件形态与组合方式。
- 语义尽量对齐 Base UI：受控/非受控、`onXxxChange` 的事件详情、`data-*` 状态、ARIA。
- 组件源码是可交付物：按目录复制即可使用，不依赖上游组件运行时。

**非目标**

- 不追求与 shadcn 逐像素一致；主题 token 层未完整移植，部分间距/圆角可能不同。
- 不引入 `@radix-ui` / `@base-ui` / Kobalte / TanStack 等运行时。

## 2. 目录与职责

```
src/
├── components/<name>/           # 一个组件一个目录（kebab-case）
│   ├── <Name>/                  # 根状态组件（Context + Provider）
│   ├── <SubComponent>/          # 子部件，各自 index.ts / tsx / types
│   ├── <name>.types.ts          # 跨部件共享类型
│   ├── <name>.utils.ts          # 共享纯函数
│   └── DESIGN.md                # 复杂组件的设计文档（中文）
├── lib/index.ts                 # 兼容出口：re-export @neut/positioner
├── types/                       # BaseProps / PolymorphicProps 等
├── utils/                       # cn / mergeRefs / 事件详情 / roving navigation
├── hooks/                       # 跨组件 hooks
└── styles/                      # Tailwind 入口、动画、i18n 字体

packages/
└── positioner/                  # 自研浮层定位（private workspace 包）
    ├── src/
    └── tests/
```

单文件只承担一件事：**渲染 / 状态 / 交互算法 / ARIA 语义** 解耦。交互算法尽量抽成可独立单测的函数或
hook（如 `Tabs/useTabsKeyboard.ts`、`MessageScroller` 的多个 `message-scroller.*.ts`）。

## 3. 受控 / 非受控

统一模式：**`props.value !== undefined` 即受控**。受控时只回调、不写内部状态；非受控时写内部信号并照常回调。

`default*` 是**初始种子**，只在初始化时读一次：父级后续改 `default*` 不应覆盖用户已经产生的本地状态。
因此用 `untrack(() => props.default*)` 声明一次性快照，**不要**写成
`createSignal(() => props.default*)`——Solid 2 的函数初始化是可写派生信号，父级改 `default*`
会让它重新派生并覆盖用户写入（Calendar 的 `defaultMonth` 就被 P1-06 点名过，见
[AUDIT_REPORT.md](../AUDIT_REPORT.md) P1-06）。

```tsx
// 默认值用 untrack 一次性快照：父级后续改 default 不覆盖本地编辑。
const [internal, setInternal] = createSignal(untrack(() => props.defaultValue));
const value = () => props.value !== undefined ? props.value : internal();

const setValue = (next: T) => {
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
};
```

`untrack` 只留给确实固定不变的一次性快照（默认值、挂载时注册的 ref 等）；其他响应式 props
仍应放进跟踪作用域（JSX、memo、effect compute），不能拿 `untrack` 消 `STRICT_READ_UNTRACKED` 的告警。
非受控状态的写入与 `form.reset()` 等路径都以这份初始快照为准。

变体：

- 布尔开合：`open` / `defaultOpen` / `onOpenChange`（Dialog、Popover、Tooltip、Sheet、Drawer、DropdownMenu…）。
- 选择值：`value` / `defaultValue` / `onValueChange`（Tabs、ToggleGroup、Select、Combobox、Calendar…）。
- 值可能为 `null`（NumberInput、Select 的受控清空）时，用 `undefined` 区分“未受控”，`null` 表示空值。

状态通常收敛在根组件的 **Context + Provider** 中，子部件通过 `useXxxContext("组件名")` 消费；缺失时抛中文错误
（如 `TabsList 必须渲染在 Tabs 内部`）。

## 4. 事件详情（ChangeEventDetails）

部分回调的第二个参数对齐 Base UI 的 `ChangeEventDetails`：

```ts
interface ChangeEventDetails<R extends string = string> {
    reason: R;                 // 触发来源
    event: Event | undefined;
    trigger: Element | undefined;
    cancel(): void;           // 阻止组件提交本次变更
    readonly isCanceled: boolean;
}
```

`cancel()` 必须在组件提交状态**之前**调用才有效；`isCanceled` 用 getter 实时读取，不是快照。
不是所有回调都有事件详情：Dialog / Popover / Tooltip / Select 等只回调布尔值或值本身；带 `reason` 的组件见
[组件目录](./components.md)。

通用构造函数在 `~/utils`：`createChangeEventDetails(reason, event, trigger)`。

## 5. 多态组件

用 `PolymorphicProps<T, Extra, EnableAs>`（`~/types`），通过 `component` 指定真实标签/组件：

```tsx
import { dynamic } from "@solidjs/web";

const Component = dynamic(() => props.component ?? "div");

<Component
    {...props}
    ref={mergeRefs(internalRef, props.ref)}
/>;
```

- `BaseProps` 提供 `class`（`JSX.ClassValue`，支持字符串/对象/数组）/ `dir` / `style`。Solid 2 不再有原生 `classList` prop，旧用法应合并到 `class`。
- 默认标签：Button = `"button"`，ContextMenuTrigger = `"div"`，其余见类型文件。
- 需要转发 ref 时用 `mergeRefs(内部ref, forwardRef(() => props.ref), ...)`，不要覆盖调用方的 ref。
  `forwardRef` 在 `untrack` 中读取 ref prop：ref 不是响应式数据，且 ref 回调运行在
  未跟踪作用域，直接读 merge/props 视图会触发 `STRICT_READ_UNTRACKED`。

## 6. 样式与状态属性

- Tailwind v4；类名合并用 `cn`（`~/utils`，直接来自 `cn` 包）。
- 变体用 `class-variance-authority`；较大的样式常量放 `*.styles.ts`。
- 组件的公开/主要渲染元素按约定带 `data-slot="<component>-<part>"`，命名与 shadcn 对齐；
  少数内部辅助元素没有 `data-slot`，以源码为准。
- 状态样式统一走 `data-*` 变体：`data-open:`、`data-closed:`、`data-highlighted:`、
  `data-disabled:`、`data-inset:`、`data-[variant=destructive]:`。
- 本实现常把 shadcn 的 `focus:` 换成 `data-highlighted:`：焦点留在浮层上，用
  `aria-activedescendant` 表达高亮。
- 浮层采用 **两层结构**：外层只做 `transform: translate()` 定位，内层做视觉与进出场动画；
  同一个元素不能同时承担定位 transform 和动画 transform。

## 7. 浮层与键盘

- 定位统一走 `packages/positioner`（`createPositioner` + middleware），组件仍从 `~/lib` 消费兼容出口，见 [定位器](./positioner.md)。
- 右键/光标跟随用 `createVirtualElement({ x, y, contextElement })`。
- 菜单类组件把焦点停在浮层上，用 `aria-activedescendant` + `data-highlighted` 表达高亮；
  Tabs / ToggleGroup 用 roving focus（焦点在项之间移动）。方向键、Home/End、typeahead 的语义对齐 Base UI。
- 模态浮层默认锁页面滚动（`lockScroll`，多数默认 `true`）；嵌套浮层用引用计数避免提前解锁。

## 8. 事件绑定

- 组件**不暴露**同名事件 prop 时：用 `addEventListener` 绑定，但**不能**在 ref 回调里调用
  `onCleanup`——Solid 2 的 ref 回调不拥有 owner。统一用 `createRefEffect(setup)`：
  setup 在组件体的 tracked effect 里执行并返回解绑函数，元素卸载/替换时由 effect cleanup 回收。

  ```tsx
  const attach = createRefEffect((el: HTMLButtonElement) => {
    const onClick = () => {/* ... */};
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  });
  return <button ref={attach} />;
  ```

  这与浮层 trigger（Dialog/Popover/Drawer 等）的绑定方式一致，避免在未拥有 owner 的
  ref 回调中创建响应式原语。
- 组件**要暴露**事件 prop 时：显式 `omit` 出来，先执行内部逻辑，再用 `callEventHandler` 调用户回调
  （兼容 Solid 的 bound handler `[handler, data]`）。

## 9. 构建与导出

- Vite library 模式自动扫描 `src/components/*/index.ts`、`src/hooks/index.ts`、`src/utils/index.ts`。
- 新增顶层组件：建 `src/components/<name>/index.ts`，在 `src/index.ts` 加 `export * from "~/components/<name>";`。
- `package.json` 的 `exports` 提供 `@neut/ui`、`/hooks`、`/hooks/*`、`/utils`、`/utils/*`、`/components/*`。
- `bun run build` 生成单份 `dist/`（客户端，`solidPlugin({ ssr: true })` 的
  hydratable DOM）；不再生成 `dist/dev`。开发期诊断由 `import.meta.env.DEV` 守卫，
  生产构建时静态裁掉，不在运行时执行。
- **SSR 产物暂缓**：当前版本不生成 `dist/server`，`exports` 也不提供 `node` 条件；
  `vite.config.ssr.ts` 与 SSR/hydration 脚本保留给后续修复产物结构时使用，不接入
  `build` / `check:build`。客户端产物仍保持 hydratable，便于将来恢复。
- `dist/` 是生成物，不要手改。
