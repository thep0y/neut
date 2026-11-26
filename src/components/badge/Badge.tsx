import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { badgeVariants } from "./Badge.styles";
import type { BadgeProps } from "./Badge.types";

export const Badge = (props: BadgeProps) => {
  const others = createMemo(() => ({ ...omit(props, "variant", "class") }));

  return (
    <span
      data-slot="badge"
      class={[clsx(badgeVariants({ variant: props.variant }), props.class)]}
      {...others()}
    />
  );
};
