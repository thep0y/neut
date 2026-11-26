import { createMemo, createSignal, merge, omit } from "solid-js";
import type { SwitchProps } from "./Switch.types";
import { callEventHandler, clsx } from "~/utils";
import { classes } from "./Switch.styles";

export const Switch = (props: SwitchProps) => {
  const merged = merge({ size: "md" } as const, props);

  const others = omit(merged, "id", "checked", "defaultChecked", "onCheckedChange", "size", "disabled", "name", "value", "class", "onKeyDown");;

  const [internalChecked, setInternalChecked] = createSignal(
    merged.defaultChecked ?? false,
  );

  const toggle = () => {
    if (merged.checked !== undefined) {
      setInternalChecked(merged.checked);
      merged.onCheckedChange?.(!merged.checked);
      return;
    }

    const newChecked = !internalChecked();
    setInternalChecked(newChecked);
    merged.onCheckedChange?.(newChecked);
  };

  const handleClick = () => {
    if (merged.disabled) return;
    toggle();
  };

  /**
   * span + role="switch" 不会像原生 button 那样把 Space/Enter 合成 click，
   * 因此必须显式处理。Space 是 ARIA switch 的必需键；Enter 对齐 shadcn 的
   * button 实现。先让用户 onKeyDown 跑，用户 preventDefault 表示自行处理。
   */
  const handleKeyDown = (event: KeyboardEvent) => {
    callEventHandler(merged.onKeyDown, event);
    if (event.defaultPrevented || merged.disabled) return;
    if (event.key !== " " && event.key !== "Enter") return;

    event.preventDefault();
    if (event.repeat) return;
    toggle();
  };

  const checked = createMemo(() =>
    merged.checked !== undefined ? merged.checked : internalChecked(),
  );

  return (
    <span
      data-slot="switch"
      data-size={merged.size}
      data-checked={(checked() === undefined ? undefined : typeof checked() === "boolean" ? (checked() ? "true" : "false") : checked())}
      data-disabled={(merged.disabled === undefined ? undefined : typeof merged.disabled === "boolean" ? (merged.disabled ? "true" : "false") : merged.disabled)}
      role="switch"
      tabindex={0}
      aria-checked={(checked() === undefined ? undefined : typeof checked() === "boolean" ? (checked() ? "true" : "false") : checked())}
      aria-disabled={(merged.disabled === undefined ? undefined : typeof merged.disabled === "boolean" ? (merged.disabled ? "true" : "false") : merged.disabled)}
      class={[clsx(classes.switch, merged.class)]}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      {...others}
    >
      <span
        data-slot="switch-thumb"
        class={classes.thumb}
        data-checked={(checked() === undefined ? undefined : typeof checked() === "boolean" ? (checked() ? "true" : "false") : checked())}
      />
      <input
        id={merged.id}
        tabindex={-1}
        aria-hidden="true"
        type="checkbox"
        checked={checked()}
        name={merged.name}
        value={merged.value}
        class="sr-only"
        disabled={merged.disabled}
      />
    </span>
  );
};
