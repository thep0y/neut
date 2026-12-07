import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function PopoverHeader(props: ComponentProps<"div">) {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-slot="popover-header"
      class={cn("flex flex-col gap-0.5 text-sm", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}
