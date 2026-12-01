import { omit } from "solid-js";
import { clsx } from "~/utils";
import classes from "./CardTitle.styles";
import type { CardTitleProps } from "./CardTitle.types";

export const CardTitle = (props: CardTitleProps) => {
  const rest = omit(props, "class");

  return (
    <div
      data-slot="card-title"
      class={[clsx(classes, props.class)]}
      {...rest}
    />
  );
};
