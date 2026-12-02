# example

独立的消费者示例工程，用来验证「像使用方一样」引入 @neut/ui 的完整体验。

- 通过 Vite alias 直接消费仓库源码 `../src/index.ts`（不是已发布的 dist），
  因此示例永远反映当前分支的组件行为；构建时会一并编译根目录的 positioner。
- 样式复用 `src/styles/index.css`，并通过 `@source "../../src"` 让 Tailwind 扫描组件源码。
- 与根项目相互独立：有自己的 `package.json` 与 `bun.lock`，不参与根 `bun run check`。

## 命令

```bash
cd example
bun install
bun run dev    # 开发预览
bun run build  # tsc -b && vite build
```

> 需要 Solid 2（`solid-js@2`、`@solidjs/web`、`@solidjs/vite-plugin`）。
> 从已发布包消费的写法见根目录 README / docs/getting-started.md。
