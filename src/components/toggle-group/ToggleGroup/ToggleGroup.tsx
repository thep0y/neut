import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { callEventHandler } from "~/utils";
import {
  createToggleGroupState,
  ToggleGroupContext,
} from "./ToggleGroup.context";
import { toggleGroupVariants } from "./ToggleGroup.styles";
import type { ToggleGroupProps, ToggleGroupValue } from "./ToggleGroup.types";
import { useToggleGroupKeyboard } from "./useToggleGroupKeyboard";
import type { JSX } from "@solidjs/web";

/**
 * ToggleGroup 根组件:渲染 `<div role="group">`,输出样式与语义钩子
 * (`data-orientation` / `data-vertical` / `data-horizontal` / `data-multiple`
 * / `data-disabled` / `data-spacing` / `data-variant` / `data-size`),
 * 并挂载 roving focus 键盘导航。
 *
 * 单选模式(默认)的 value 是标量,多选模式(`multiple`)才是数组:
 *
 * @example
 * ```tsx
 * // 单选
 * <ToggleGroup defaultValue="bold" onValueChange={(v) => ...}>
 *   <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
 * </ToggleGroup>
 *
 * // 多选
 * <ToggleGroup multiple value={["bold"]} onValueChange={(v) => ...}>
 *   <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
 * </ToggleGroup>
 * ```
 */
export function ToggleGroup<TValue extends ToggleGroupValue = ToggleGroupValue>(
  props: ToggleGroupProps<TValue>,
): JSX.Element {
  const rest = createMemo(() => ({
    ...omit(
      props,
      "value",
      "defaultValue",
      "onValueChange",
      "multiple",
      "disabled",
      "orientation",
      "loopFocus",
      "spacing",
      "variant",
      "size",
      "class",
      "style",
      "dir",
      "onKeyDown",
      "children",
    ),
  }));

  // 默认值与单选/多选的差异统一由状态层处理,渲染用 ctx 里的已解析值
  const ctx = createToggleGroupState<TValue>(props);
  const { handleKeyDown } = useToggleGroupKeyboard(ctx);
  const isVertical = () => ctx.orientation() === "vertical";

  return (
    <div
      role="group"
      data-slot="toggle-group"
      data-variant={ctx.variant()}
      data-size={ctx.size()}
      data-spacing={ctx.spacing()}
      data-orientation={ctx.orientation()}
      // 拼接态样式依赖 data-vertical / data-horizontal(与 tabs 根保持一致)
      data-vertical={isVertical() ? "" : null}
      data-horizontal={isVertical() ? null : ""}
      data-multiple={ctx.multiple() ? "" : null}
      data-disabled={ctx.disabled() ? "" : null}
      aria-disabled={ctx.disabled() ? "true" : undefined}
      dir={props.dir}
      // --gap 作为 spacing 的样式入口,用户 style 可覆盖
      style={{ "--gap": ctx.spacing(), ...props.style } as JSX.CSSProperties}
      class={[clsx(toggleGroupVariants(), props.class)]}
      onKeyDown={(e) => {
        callEventHandler(props.onKeyDown, e);
        if (!e.defaultPrevented) handleKeyDown(e);
      }}
      {...rest()}
    >
      <ToggleGroupContext value={ctx}>{props.children}</ToggleGroupContext>
    </div>
  );
}
