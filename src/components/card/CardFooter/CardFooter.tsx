import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import classes from "./CardFooter.styles";
import type { CardFooterProps } from "./CardFooter.types";

export const CardFooter = (props: CardFooterProps) => {
  const rest = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="card-footer"
      class={[clsx(classes, props.class)]}
      {...rest()}
    />
  );
};
