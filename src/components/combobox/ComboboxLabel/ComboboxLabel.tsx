import { cn } from "~/utils";
import type { JSX } from "@solidjs/web";

export function ComboboxLabel(props: {
  children?: JSX.Element;
  class?: string;
}) {
  return (
    <div
      data-slot="combobox-label"
      class={cn("px-2 py-1.5 text-xs text-muted-foreground", props.class)}
    >
      {props.children}
    </div>
  );
}
