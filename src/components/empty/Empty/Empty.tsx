import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function Empty(props: ComponentProps<"div">) {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-slot="empty"
      class={cn(
        "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-xl border-dashed p-6 text-center text-balance",
        props.class,
      )}
      {...rest}
    >
      {props.children}
    </div>
  );
}
