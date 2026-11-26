import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import classes from "./CardContent.styles";
import type { CardContentProps } from "./CardContent.types";

export const CardContent = (props: CardContentProps) => {
  const rest = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="card-content"
      class={[clsx(classes, props.class)]}
      {...rest()}
    />
  );
};
