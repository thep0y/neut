import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function EmptyContent(props: ComponentProps<"div">) {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-slot="empty-content"
      class={cn(
        "flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance",
        props.class,
      )}
      {...rest}
    >
      {props.children}
    </div>
  );
}
