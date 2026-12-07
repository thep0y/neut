import { omit } from "solid-js";
import { cn } from "~/utils";
import classes from "./CardContent.styles";
import type { CardContentProps } from "./CardContent.types";

export const CardContent = (props: CardContentProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div data-slot="card-content" class={[cn(classes, props.class)]} {...rest}>
      {props.children}
    </div>
  );
};
