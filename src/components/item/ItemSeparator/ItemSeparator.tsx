import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemSeparatorProps } from "./ItemSeparator.types";
import { Separator } from "~/components/separator";

export const ItemSeparator = (props: ItemSeparatorProps) => {
  const others = omit(props, "class");

  return (
    <Separator
      data-slot="item-separator"
      orientation="horizontal"
      class={[cn("my-2", props.class)]}
      {...others}
    />
  );
};
