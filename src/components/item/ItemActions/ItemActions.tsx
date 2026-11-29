import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { ItemActionsProps } from "./ItemActions.types";

export const ItemActions = (props: ItemActionsProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="item-actions"
      class={[clsx("flex items-center gap-2", props.class)]}
      {...others()}
    />
  );
};
