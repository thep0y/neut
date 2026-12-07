import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemTitleProps } from "./ItemTitle.types";

export const ItemTitle = (props: ItemTitleProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="item-title"
      class={[
        cn(
          "line-clamp-1 flex w-fit items-center gap-2 text-sm leading-snug font-medium underline-offset-4",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};
