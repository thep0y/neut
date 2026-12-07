import { omit } from "solid-js";
import { cn } from "~/utils";
import classes from "./CardAction.styles";
import type { CardActionProps } from "./CardAction.types";

export const CardAction = (props: CardActionProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div data-slot="card-action" class={[cn(classes, props.class)]} {...rest}>
      {props.children}
    </div>
  );
};
