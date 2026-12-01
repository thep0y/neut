import { omit } from "solid-js";
import { clsx } from "~/utils";
import { badgeVariants } from "./Badge.styles";
import type { BadgeProps } from "./Badge.types";

export const Badge = (props: BadgeProps) => {
  const others = omit(props, "variant", "class");

  return (
    <span
      data-slot="badge"
      class={[clsx(badgeVariants({ variant: props.variant }), props.class)]}
      {...others}
    />
  );
};
