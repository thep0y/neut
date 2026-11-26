import { omit, createMemo } from "solid-js";
import type { AlertActionProps } from "./AlertAction.types";
import { clsx } from "~/utils";
import classes from "./AlertAction.styles";

export const AlertAction = (props: AlertActionProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="alert-action"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
