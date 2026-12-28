import { createMemo, createSignal, omit, merge, untrack } from "solid-js";
import {
  callEventHandler,
  cn,
  createChangeEventDetails,
  dataBoolean,
} from "~/utils";
import { toggleVariants } from "./Toggle.styles";
import type { ToggleProps } from "./Toggle.types";
import type { JSX } from "@solidjs/web";

export function Toggle(props: ToggleProps): JSX.Element {
  const merged = merge({ type: "button" as const }, props);

  const rest = omit(
    merged,
    "pressed",
    "defaultPressed",
    "onPressedChange",
    "variant",
    "size",
    "class",
    "type",
    "onClick",
    "children",
  );

  // defaultPressed 是初始种子：untrack 声明只读一次的一次性快照，
  // 父级后续改 default 不覆盖本地按下状态。
  const [internalPressed, setInternalPressed] = createSignal(
    untrack(() => props.defaultPressed ?? false),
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
      type={(merged.type as "button") ?? "button"}
      value={merged.value}
      data-slot="toggle"
      data-state={pressed() ? "on" : "off"}
      aria-pressed={dataBoolean(pressed())}
      class={cn(
        toggleVariants({
          variant: merged.variant,
          size: merged.size,
          class: merged.class,
        }),
      )}
      onClick={(e) => {
        callEventHandler(merged.onClick, e);
        if (!e.defaultPrevented) setPressed(!pressed(), e);
      }}
      {...rest}
    >
      {props.children}
    </button>
  );
}
