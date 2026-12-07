import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemContentProps } from "./ItemContent.types";

export const ItemContent = (props: ItemContentProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="item-content"
      class={[
        cn(
          "flex flex-1 flex-col gap-1 group-data-[size=xs]/item:gap-0 [&+[data-slot=item-content]]:flex-none",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};
