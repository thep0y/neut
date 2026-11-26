import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ItemHeaderProps } from "./ItemHeader.types";

export const ItemHeader = (props: ItemHeaderProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="item-header"
      class={[
        clsx("flex basis-full items-center justify-between gap-2", props.class),
      ]}
      {...others()}
    />
  );
};
