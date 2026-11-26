import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import classes from "./CardHeader.styles";
import type { CardHeaderProps } from "./CardHeader.types";

export const CardHeader = (props: CardHeaderProps) => {
  const rest = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="card-header"
      class={[clsx(classes, props.class)]}
      {...rest()}
    />
  );
};
