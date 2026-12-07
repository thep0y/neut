import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemFooterProps } from "./ItemFooter.types";

export const ItemFooter = (props: ItemFooterProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="item-footer"
      class={[
        cn("flex basis-full items-center justify-between gap-2", props.class),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};
