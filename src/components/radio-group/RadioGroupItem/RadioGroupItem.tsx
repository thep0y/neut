import { Show, createEffect, createMemo, createSignal, omit } from "solid-js";
import { clsx, createRefEffect, dataBoolean } from "~/utils";
import { useRadioGroupContext } from "../RadioGroup";
import type { RadioGroupItemProps } from "./RadioGroupItem.types";

/**
 * RadioGroupItem：一个 role="radio" 的按钮。选中时内部渲染指示圆点。
 * 通过 context 读取 RadioGroup 的选中值和禁用状态，支持受控/非受控。
 */
export function RadioGroupItem(props: RadioGroupItemProps) {
  const ctx = useRadioGroupContext("RadioGroupItem");

  const rest = createMemo(() => ({
    ...omit(props, "value", "disabled", "class", "style", "dir", "children"),
  }));

  const [element, setElement] = createSignal<HTMLButtonElement>();
  const checked = createMemo(() => ctx.value() === props.value);
  const isDisabled = () => ctx.disabled() || !!props.disabled;

  const select = (event: Event) => {
    if (isDisabled()) return;
    ctx.setValue(props.value, event, "item-press");
  };

  let unregister: (() => void) | undefined;

  /**
   * 当前项是否是组内唯一的 Tab 停靠点（roving tabindex）。
   *
   * disabled 与当前的选中值由调用方（effect 的 compute 阶段）传入快照，
   * 不在 effect 回调里再读响应式状态，避免 STRICT_READ_UNTRACKED。
   */
  const resolveTabStop = (
    el: HTMLButtonElement,
    disabled: boolean,
    current: string | undefined,
  ) => {
    if (disabled) return false;
    const group = el.closest<HTMLElement>('[data-slot="radio-group"]');
    if (!group) return false;
    const enabled = Array.from(
      group.querySelectorAll<HTMLButtonElement>(
        '[data-slot="radio-group-item"]:not(:disabled)',
      ),
    );
    if (current !== undefined) {
      const selected = enabled.find((item) => item.dataset.value === current);
      if (selected) return selected === el;
    }
    return enabled[0] === el;
  };

  const isRTL = (el: HTMLElement) => {
    const group = el.closest<HTMLElement>('[data-slot="radio-group"]');
    const dir = group?.getAttribute("dir") ?? el.getAttribute("dir");
    if (dir === "rtl") return true;
    if (dir === "ltr") return false;
    return getComputedStyle(el).direction === "rtl";
  };

  const attachListeners = (el: HTMLButtonElement) => {
    const onClick = (event: Event) => select(event);
    const onKeyDown = (e: KeyboardEvent) => {
      if (isDisabled()) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        // 走原生 click，保证用户的 onClick 与内部 select 同一条路径。
        el.click();
        return;
      }

      if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
        e.preventDefault();
        const group = el.closest<HTMLElement>('[data-slot="radio-group"]');
        const values = Array.from(
          group?.querySelectorAll<HTMLButtonElement>(
            '[data-slot="radio-group-item"]:not(:disabled)',
          ) ?? [],
        )
          .map((item) => item.dataset.value)
          .filter((value): value is string => value !== undefined);
        if (values.length === 0) return;
        const currentIndex = values.indexOf(props.value);
        const rtl = isRTL(el);
        const forward =
          e.key === "ArrowDown" ||
          (e.key === "ArrowRight" && !rtl) ||
          (e.key === "ArrowLeft" && rtl);
        const nextIndex =
          currentIndex === -1
            ? forward
              ? 0
              : values.length - 1
            : (currentIndex + (forward ? 1 : -1) + values.length) %
              values.length;
        const nextValue = values[nextIndex];
        ctx.setValue(nextValue, e, "keyboard");
        ctx.focusItem(nextValue);
      }
    };

    el.addEventListener("click", onClick);
    el.addEventListener("keydown", onKeyDown);
    unregister = ctx.registerItem(props.value, el);

    return () => {
      el.removeEventListener("click", onClick);
      el.removeEventListener("keydown", onKeyDown);
      unregister?.();
    };
  };

  createEffect(
    () => ({ el: element(), disabled: isDisabled(), value: ctx.value() }),
    ({ el, disabled, value }) => {
      if (!el) return;
      el.tabIndex = resolveTabStop(el, disabled, value) ? 0 : -1;
    },
  );

  return (
    <button
      ref={createRefEffect((el) => {
        setElement(el);
        return attachListeners(el);
      })}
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
      {...rest()}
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
