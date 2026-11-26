import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export function EmptyDescription(props: ComponentProps<"div">) {
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      data-slot="empty-description"
      class={clsx(
        "text-sm/relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        props.class,
      )}
      {...rest()}
    />
  );
}
