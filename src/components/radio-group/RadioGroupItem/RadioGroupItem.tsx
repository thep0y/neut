import { Show, createEffect, createMemo, createSignal, omit } from "solid-js";
import { callEventHandler, clsx, createRefEffect, dataBoolean } from "~/utils";
import { useRadioGroupContext } from "../RadioGroup";
import type { RadioGroupItemProps } from "./RadioGroupItem.types";

/**
 * RadioGroupItem：一个 role="radio" 的按钮。选中时内部渲染指示圆点。
 * 通过 context 读取 RadioGroup 的选中值和禁用状态，支持受控/非受控。
 */
export function RadioGroupItem(props: RadioGroupItemProps) {
  const ctx = useRadioGroupContext("RadioGroupItem");

  const rest = omit(
    props,
    "value",
    "disabled",
    "class",
    "style",
    "dir",
    "children",
    "onClick",
    "onKeyDown",
  );

  const [element, setElement] = createSignal<HTMLButtonElement>();
  const checked = createMemo(() => ctx.value() === props.value);
  const isDisabled = () => ctx.disabled() || !!props.disabled;

  const select = (event: Event) => {
    ctx.setValue(props.value, event, "item-press");
  };

  const isRTL = (el: HTMLElement) => {
    const group = el.closest<HTMLElement>('[data-slot="radio-group"]');
    const dir = group?.getAttribute("dir") ?? el.getAttribute("dir");
    if (dir === "rtl") return true;
    if (dir === "ltr") return false;
    return getComputedStyle(el).direction === "rtl";
  };

  const handleClick = (
    event: MouseEvent & { currentTarget: HTMLButtonElement },
  ) => {
    callEventHandler(props.onClick, event);
    if (event.defaultPrevented || isDisabled()) return;
    select(event);
  };

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  ) => {
    callEventHandler(props.onKeyDown, event);
    if (event.defaultPrevented || isDisabled()) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      // 走原生 click，保证用户的 onClick 与内部 select 同一条路径。
      event.currentTarget.click();
      return;
    }

    if (
      ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)
    ) {
      event.preventDefault();
      const group = event.currentTarget.closest<HTMLElement>(
        '[data-slot="radio-group"]',
      );
      const values = Array.from(
        group?.querySelectorAll<HTMLButtonElement>(
          '[data-slot="radio-group-item"]:not(:disabled)',
        ) ?? [],
      )
        .map((item) => item.dataset.value)
        .filter((value): value is string => value !== undefined);
      if (values.length === 0) return;
      const currentIndex = values.indexOf(props.value);
      const rtl = isRTL(event.currentTarget);
      const forward =
        event.key === "ArrowDown" ||
        (event.key === "ArrowRight" && !rtl) ||
        (event.key === "ArrowLeft" && rtl);
      const nextIndex =
        currentIndex === -1
          ? forward
            ? 0
            : values.length - 1
          : (currentIndex + (forward ? 1 : -1) + values.length) % values.length;
      const nextValue = values[nextIndex];
      ctx.setValue(nextValue, event, "keyboard");
      ctx.focusItem(nextValue);
    }
  };

  createEffect(
    () => ({ el: element(), tabStop: ctx.tabStop() }),
    ({ el, tabStop }) => {
      if (!el) return;
      el.tabIndex = tabStop === props.value ? 0 : -1;
    },
  );

  return (
    <button
      ref={createRefEffect((el) => {
        setElement(el);
        return ctx.registerItem(props.value, el, isDisabled);
      })}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      type="button"
      role="radio"
      aria-checked={dataBoolean(checked())}
      data-slot="radio-group-item"
      data-value={props.value}
      data-checked={checked() ? "" : undefined}
      data-unchecked={checked() ? undefined : ""}
      disabled={isDisabled()}
      style={props.style}
      dir={props.dir}
      class={[
        clsx(
          "group/radio-group-item peer relative flex aspect-square size-4 shrink-0 items-center justify-center rounded-full border border-input outline-none transition-colors",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary",
          "dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
          "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary",
          props.class,
        ),
      ]}
      {...rest}
    >
      <Show when={checked()}>
        <span
          data-slot="radio-group-indicator"
          class="size-2 rounded-full bg-primary-foreground"
        />
      </Show>
    </button>
  );
}
