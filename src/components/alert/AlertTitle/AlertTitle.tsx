import { omit } from "solid-js";
import type { AlertTitleProps } from "./AlertTitle.types";
import { cn } from "~/utils";
import classes from "./AlertTitle.styles";

export const AlertTitle = (props: AlertTitleProps) => {
  const others = omit(props, "class", "children");

  return (
    <div data-slot="alert-title" class={[cn(classes, props.class)]} {...others}>
      {props.children}
    </div>
  );
};
