import { clsx } from "~/utils";
import { classes } from "./CheckboxIndicator.styles";
import { Check } from "@lucide/solid";
import { Show } from "solid-js";
import type { CheckboxIndicatorProps } from "./CheckboxIndicator.types";

export const CheckboxIndicator = (props: CheckboxIndicatorProps) => {
  return (
    <Show when={props.checked}>
      <span
        data-slot="checkbox-indicator"
        data-checked=""
        class={[clsx(classes, props.class)]}
      >
        <Check />
      </span>
    </Show>
  );
};
