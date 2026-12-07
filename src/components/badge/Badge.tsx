import { omit } from "solid-js";
import { cn } from "~/utils";
import { badgeVariants } from "./Badge.styles";
import type { BadgeProps } from "./Badge.types";

export const Badge = (props: BadgeProps) => {
  const others = omit(props, "variant", "class", "children");

  return (
    <span
      data-slot="badge"
      class={[cn(badgeVariants({ variant: props.variant }), props.class)]}
      {...others}
    >
      {props.children}
    </span>
  );
};
