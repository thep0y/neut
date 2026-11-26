import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ItemFooterProps } from "./ItemFooter.types";

export const ItemFooter = (props: ItemFooterProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="item-footer"
      class={[
        clsx("flex basis-full items-center justify-between gap-2", props.class),
      ]}
      {...others()}
    />
  );
};
