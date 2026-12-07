import { omit } from "solid-js";
import type { AlertActionProps } from "./AlertAction.types";
import { cn } from "~/utils";
import classes from "./AlertAction.styles";

export const AlertAction = (props: AlertActionProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="alert-action"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
