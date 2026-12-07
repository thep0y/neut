import { omit } from "solid-js";
import { cn } from "~/utils";
import classes from "./CardFooter.styles";
import type { CardFooterProps } from "./CardFooter.types";

export const CardFooter = (props: CardFooterProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div data-slot="card-footer" class={[cn(classes, props.class)]} {...rest}>
      {props.children}
    </div>
  );
};
