import { omit } from "solid-js";
import { cn } from "~/utils";
import { emptyMediaVariants } from "./EmptyMedia.styles";
import type { ComponentProps } from "@solidjs/web";

export function EmptyMedia(
  props: ComponentProps<"div"> & {
    variant?: "default" | "icon";
  },
) {
  const rest = omit(props, "variant", "class", "children");
  return (
    <div
      data-slot="empty-icon"
      data-variant={props.variant}
      class={cn(
        emptyMediaVariants({
          variant: props.variant ?? "default",
          class: props.class,
        }),
      )}
      {...rest}
    >
      {props.children}
    </div>
  );
}
