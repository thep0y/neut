import { omit } from "solid-js";
import { cn } from "~/utils";
import classes from "./CardHeader.styles";
import type { CardHeaderProps } from "./CardHeader.types";

export const CardHeader = (props: CardHeaderProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div data-slot="card-header" class={[cn(classes, props.class)]} {...rest}>
      {props.children}
    </div>
  );
};
