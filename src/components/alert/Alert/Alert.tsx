import { omit } from "solid-js";
import type { AlertProps } from "./Alert.types";
import { cn } from "~/utils";
import { alertVariants } from "./Alert.styles";

export const Alert = (props: AlertProps) => {
  const others = omit(props, "variant", "class", "children");

  return (
    <div
      data-slot="alert"
      role="alert"
      class={[cn(alertVariants({ variant: props.variant }), props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
