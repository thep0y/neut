import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemHeaderProps } from "./ItemHeader.types";

export const ItemHeader = (props: ItemHeaderProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="item-header"
      class={[
        cn("flex basis-full items-center justify-between gap-2", props.class),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};
