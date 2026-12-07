import { omit } from "solid-js";
import { cn } from "~/utils";
import classes from "./CardTitle.styles";
import type { CardTitleProps } from "./CardTitle.types";

export const CardTitle = (props: CardTitleProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div data-slot="card-title" class={[cn(classes, props.class)]} {...rest}>
      {props.children}
    </div>
  );
};
