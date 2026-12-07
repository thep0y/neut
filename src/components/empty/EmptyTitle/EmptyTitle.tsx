import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function EmptyTitle(props: ComponentProps<"div">) {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-slot="empty-title"
      class={cn("text-sm font-medium tracking-tight", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}
