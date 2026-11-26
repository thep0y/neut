import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function PopoverDescription(props: ComponentProps<"div">) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      data-slot="popover-description"
      class={clsx("text-muted-foreground", props.class)}
      {...rest()}
    />
  );
}
