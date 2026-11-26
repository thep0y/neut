import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function EmptyTitle(props: ComponentProps<"div">) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      data-slot="empty-title"
      class={clsx("text-sm font-medium tracking-tight", props.class)}
      {...rest()}
    />
  );
}
