import {
  Show,
  createSignal,
  createEffect,
  omit,
  createMemo,
  merge,
} from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { ArrowDown } from "@lucide/solid";
import { clsx } from "~/utils";
import { useMessageScrollerContext } from "../message-scroller.context";
import type { MessageScrollerButtonProps } from "../message-scroller.types";

/**
 * 滚动控件：滚到会话的开始/结束；该方向没有内容时置为 inert 并移出 tab 序列。
 * 默认渲染箭头图标 + sr-only 文案，传入 children 可自定义内容（如 "Jump to latest"）。
 */
export function MessageScrollerButton(props: MessageScrollerButtonProps) {
  const ctx = useMessageScrollerContext("MessageScrollerButton");
  const merged = merge(
    {
      direction: "end" as const,
      behavior: "smooth" as ScrollBehavior,
      variant: "secondary",
      size: "icon-sm",
      component: "button" as const,
      type: "button" as const,
    },
    props,
  );
  const rest = createMemo(() => ({
    ...omit(
      merged,
      "class",
      "direction",
      "behavior",
      "variant",
      "size",
      "children",
      "component",
      "onClick",
      "type",
      "tabindex",
    ),
  }));

  const active = () =>
    merged.direction === "end" ? ctx.scrollableEnd() : ctx.scrollableStart();
  // aria-label 与 sr-only 文案共用同一个默认值，避免用户覆盖 aria-label 后
  // 可见文字仍是英文默认值、和无障碍名称不一致。
  const label = () =>
    merged["aria-label"] ??
    (merged.direction === "end" ? "Scroll to end" : "Scroll to start");
  const Component = dynamic(() => merged.component as ValidComponent);
  const [element, setElement] = createSignal<HTMLElement>();
  createEffect(
    () => ({ element: element(), active: active() }),
    ({ element: el, active: isActive }) => {
      if (el) el.inert = !isActive;
    },
  );

  const handleClick = (event: MouseEvent & { currentTarget: Element }) => {
    if (!active()) return;
    // Solid 的 EventHandlerUnion 可能是 [handler, data] 形式，需手动分发
    const handler = merged.onClick as
      | ((event: MouseEvent) => void)
      | [(data: unknown, event: MouseEvent) => void, unknown]
      | undefined;
    if (Array.isArray(handler)) handler[0](handler[1], event);
    else handler?.(event);
    if (event.defaultPrevented) return;
    // 键盘激活（detail=0）保留焦点，否则方向键/PageDown 会退回文档滚动；
    // 鼠标点击才 blur，避免按钮在指针离开后仍保持焦点样式。
    if (event.detail > 0) (event.currentTarget as HTMLElement).blur();
    if (merged.direction === "start") {
      ctx.scrollToStart({ behavior: merged.behavior });
    } else {
      ctx.scrollToEnd({ behavior: merged.behavior });
    }
  };

  return (
    <Component
      {...rest()}
      ref={(el: HTMLElement) => setElement(el)}
      type={merged.type}
      data-slot="message-scroller-button"
      data-direction={merged.direction}
      data-variant={merged.variant}
      data-size={merged.size}
      data-active={active() ? "true" : "false"}
      tabindex={active() ? (merged.tabindex ?? 0) : -1}
      aria-label={label()}
      onClick={handleClick}
      class={[
        clsx(
          "absolute left-1/2 z-10 inline-flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md transition-[translate,scale,opacity] duration-200 hover:bg-muted hover:text-foreground",
          "data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)]",
          "data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)]",
          "data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full",
          "data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full",
          "data-[direction=start]:[&_svg]:rotate-180",
          merged.class,
        ),
      ]}
    >
      <Show
        when={merged.children}
        fallback={
          <>
            <ArrowDown class="size-4" />
            <span class="sr-only">{label()}</span>
          </>
        }
      >
        {/* 直接渲染既有元素，而不是在 Show 的 untrack 回调里立即调用条件 accessor——
            那样会读到 Show 内部的 condition memo，触发 STRICT_READ_UNTRACKED。 */}
        {merged.children}
      </Show>
    </Component>
  );
}
