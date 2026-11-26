import { omit, createMemo } from "solid-js";
import type { AlertTitleProps } from "./AlertTitle.types";
import { clsx } from "~/utils";
import classes from "./AlertTitle.styles";

export const AlertTitle = (props: AlertTitleProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="alert-title"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
