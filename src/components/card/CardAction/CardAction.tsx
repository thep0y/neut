import { omit } from "solid-js";
import { clsx } from "~/utils";
import classes from "./CardAction.styles";
import type { CardActionProps } from "./CardAction.types";

export const CardAction = (props: CardActionProps) => {
  const rest = omit(props, "class");

  return (
    <div
      data-slot="card-action"
      class={[clsx(classes, props.class)]}
      {...rest}
    />
  );
};
