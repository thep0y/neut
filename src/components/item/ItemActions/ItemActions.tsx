import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemActionsProps } from "./ItemActions.types";

export const ItemActions = (props: ItemActionsProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="item-actions"
      class={[cn("flex items-center gap-2", props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
