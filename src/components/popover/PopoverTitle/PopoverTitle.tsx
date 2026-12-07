import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function PopoverTitle(props: ComponentProps<"div">) {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-slot="popover-title"
      class={cn("font-medium", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}
