import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ItemSeparatorProps } from "./ItemSeparator.types";
import { Separator } from "~/components/separator";

export const ItemSeparator = (props: ItemSeparatorProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <Separator
      data-slot="item-separator"
      orientation="horizontal"
      class={[clsx("my-2", props.class)]}
      {...others()}
    />
  );
};
