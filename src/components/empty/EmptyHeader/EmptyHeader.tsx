import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function EmptyHeader(props: ComponentProps<"div">) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      data-slot="empty-header"
      class={clsx("flex max-w-sm flex-col items-center gap-2", props.class)}
      {...rest()}
    />
  );
}
