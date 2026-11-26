import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function PopoverTitle(props: ComponentProps<"div">) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      data-slot="popover-title"
      class={clsx("font-medium", props.class)}
      {...rest()}
    />
  );
}
