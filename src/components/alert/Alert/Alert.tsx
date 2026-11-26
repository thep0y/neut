import { omit, createMemo } from "solid-js";
import type { AlertProps } from "./Alert.types";
import { clsx } from "~/utils";
import { alertVariants } from "./Alert.styles";

export const Alert = (props: AlertProps) => {
  const others = createMemo(() => ({ ...omit(props, "variant", "class") }));

  return (
    <div
      data-slot="alert"
      role="alert"
      class={[clsx(alertVariants({ variant: props.variant }), props.class)]}
      {...others()}
    />
  );
};
