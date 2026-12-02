import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function EmptyHeader(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="empty-header"
      class={cn("flex max-w-sm flex-col items-center gap-2", props.class)}
      {...rest}
    />
  );
}
