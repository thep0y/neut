import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function PopoverHeader(props: ComponentProps<"div">) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      data-slot="popover-header"
      class={clsx("flex flex-col gap-0.5 text-sm", props.class)}
      {...rest()}
    />
  );
}
