import { createMemo, createSignal, omit, merge } from "solid-js";
import { clsx, createChangeEventDetails, dataBoolean } from "~/utils";
import { toggleVariants } from "./Toggle.styles";
import type { ToggleProps } from "./Toggle.types";
import type { JSX } from "@solidjs/web";

export function Toggle(props: ToggleProps): JSX.Element {
  const merged = merge({ type: "button" as const }, props);

  const rest = createMemo(() => ({
    ...omit(
      merged,
      "pressed",
      "defaultPressed",
      "onPressedChange",
      "variant",
      "size",
      "class",
      "type",
      "onClick",
    ),
  }));

  const [internalPressed, setInternalPressed] = createSignal(
    merged.defaultPressed ?? false,
  );
  const pressed = createMemo(() =>
    merged.pressed !== undefined ? merged.pressed : internalPressed(),
  );

  const setPressed = (next: boolean, event: Event) => {
    const details = createChangeEventDetails(
      "press",
      event,
      event.currentTarget as Element,
    );
    merged.onPressedChange?.(next, details);
    if (details.isCanceled) return;
    if (merged.pressed === undefined) setInternalPressed(next);
  };

  return (
    <button
      type={merged.type as "button"}
      value={merged.value}
      data-slot="toggle"
      data-state={pressed() ? "on" : "off"}
      aria-pressed={dataBoolean(pressed())}
      class={clsx(
        toggleVariants({
          variant: merged.variant,
          size: merged.size,
          class: merged.class,
        }),
      )}
      onClick={(e) => {
        // onClick 的类型是 JSX.EventHandlerUnion，含 Solid 的 [handler, data] 形式；
        // 直接 `.?(e)` 会让数组形式的 handler 静默失效（不抛错、状态也不翻转）
        const handler = merged.onClick as
          | ((e: MouseEvent) => void)
          | [(data: unknown, e: MouseEvent) => void, unknown]
          | undefined;
        if (Array.isArray(handler)) handler[0](handler[1], e);
        else handler?.(e);
        if (!e.defaultPrevented) setPressed(!pressed(), e);
      }}
      {...rest()}
    />
  );
}
