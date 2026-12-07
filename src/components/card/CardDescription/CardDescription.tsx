import { omit } from "solid-js";
import { cn } from "~/utils";
import classes from "./CardDescription.styles";
import type { CardDescriptionProps } from "./CardDescription.types";

export const CardDescription = (props: CardDescriptionProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div
      data-slot="card-description"
      class={[cn(classes, props.class)]}
      {...rest}
    >
      {props.children}
    </div>
  );
};
