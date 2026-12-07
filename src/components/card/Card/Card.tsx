import { omit } from "solid-js";
import classes from "~/components/card/Card/Card.styles";
import { cn } from "~/utils";
import type { CardProps } from "./Card.types";

export const Card = (props: CardProps) => {
  const size = () => props.size ?? "md";
  const others = omit(props, "size", "class", "children");

  return (
    <div
      data-slot="card"
      data-size={size()}
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
