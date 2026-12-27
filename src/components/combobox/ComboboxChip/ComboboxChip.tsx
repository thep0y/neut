import { Show } from "solid-js";
import { X } from "@lucide/solid";
import { cn } from "~/utils";
import { useComboboxContext } from "../Combobox/Combobox.context";
import { Button } from "~/components/button";
import type { JSX } from "@solidjs/web";

export function ComboboxChip<T = unknown>(props: {
  value: T;
  children?: JSX.Element;
  class?: string;
  showRemove?: boolean;
  /** 移除按钮的可访问名，默认 Remove */
  removeLabel?: string;
}) {
  const ctx = useComboboxContext<T>("ComboboxChip");
  return (
    <span
      data-slot="combobox-chip"
      class={cn(
        "flex h-[calc(--spacing(5.25))] w-fit items-center justify-center gap-1 rounded-sm bg-muted px-1.5 text-xs font-medium whitespace-nowrap text-foreground has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-data-[slot=combobox-chip-remove]:pr-0",
        props.class,
      )}
    >
      {props.children}
      <Show when={props.showRemove !== false}>
        <Button
          variant="ghost"
          size="xs"
          disabled={ctx.disabled()}
          data-slot="combobox-chip-remove"
          aria-label={props.removeLabel ?? "Remove"}
          class="-ml-1 opacity-50 hover:opacity-100"
          onClick={(event) => ctx.selectItem(props.value, event, "chip-remove")}
          icon={<X class="pointer-events-none" />}
        />
      </Show>
    </span>
  );
}
