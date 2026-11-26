import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { emptyMediaVariants } from "./EmptyMedia.styles";
import type { ComponentProps } from "@solidjs/web";

export function EmptyMedia(
  props: ComponentProps<"div"> & {
    variant?: "default" | "icon";
  },
) {
  const rest = createMemo(() => ({ ...omit(props, "variant", "class") }));
  return (
    <div
      data-slot="empty-icon"
      data-variant={props.variant}
      class={clsx(
        emptyMediaVariants({
          variant: props.variant ?? "default",
          class: props.class,
        }),
      )}
      {...rest()}
    />
  );
}
