import { omit } from "solid-js";
import type { AlertDescriptionProps } from "./AlertDescription.types";
import { cn } from "~/utils";
import classes from "./AlertDescription.styles";

export const AlertDescription = (props: AlertDescriptionProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="alert-description"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
