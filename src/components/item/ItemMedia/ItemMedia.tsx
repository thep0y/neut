import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemMediaProps } from "./ItemMedia.types";
import { itemMediaVariants } from "./ItemMedia.styles";

export const ItemMedia = (props: ItemMediaProps) => {
  const variant = () => props.variant ?? "ghost";

  const others = omit(props, "variant", "class", "children");

  return (
    <div
      data-slot="item-media"
      data-variant={variant()}
      class={[cn(itemMediaVariants({ variant: variant() }), props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
