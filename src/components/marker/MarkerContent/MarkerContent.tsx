import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MarkerContentProps } from "./MarkerContent.types";

export function MarkerContent(props: MarkerContentProps) {
  const rest = omit(props, "class", "children");
  return (
    <span
      {...rest}
      data-slot="marker-content"
      class={[
        cn(
          "min-w-0 break-words group-data-[variant=separator]/marker:flex-none group-data-[variant=separator]/marker:text-center *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
          props.class,
        ),
      ]}
    >
      {props.children}
    </span>
  );
}
