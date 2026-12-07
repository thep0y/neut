import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function PopoverDescription(props: ComponentProps<"div">) {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-slot="popover-description"
      class={cn("text-muted-foreground", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}
