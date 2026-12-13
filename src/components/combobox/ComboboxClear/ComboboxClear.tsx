import { X } from "@lucide/solid";
import { useComboboxContext } from "../Combobox/Combobox.context";
import { InputGroupButton } from "~/components/input-group";

export function ComboboxClear(props: {
  disabled?: boolean;
  class?: string;
  "aria-label"?: string;
}) {
  const ctx = useComboboxContext("ComboboxClear");
  return (
    <InputGroupButton
      variant="ghost"
      size="xs"
      data-slot="combobox-clear"
      aria-label={props["aria-label"] ?? "Clear"}
      disabled={ctx.disabled() || props.disabled}
      class={props.class}
      onClick={(event) => {
        // cancel() 否决清空时，输入与面板都不应跟着变。
        if (!ctx.setValue(null, "clear-press", event)) return;
        ctx.setInputValue("");
        ctx.setFilterValue("");
        ctx.setOpen(false, "clear-press", event);
      }}
      icon={<X class="pointer-events-none" />}
    />
  );
}
