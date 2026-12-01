import { omit } from "solid-js";
import type { AlertDescriptionProps } from "./AlertDescription.types";
import { clsx } from "~/utils";
import classes from "./AlertDescription.styles";

export const AlertDescription = (props: AlertDescriptionProps) => {
  const others = omit(props, "class");

  return (
    <div
      data-slot="alert-description"
      class={[clsx(classes, props.class)]}
      {...others}
    />
  );
};
