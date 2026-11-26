import { omit, createMemo } from "solid-js";
import classes from "~/components/card/Card/Card.styles";
import { clsx, mergeDefaults } from "~/utils";
import type { CardProps } from "./Card.types";

export const Card = (props: CardProps) => {
  const merged = mergeDefaults({ size: "md" } as const, props);
  const others = createMemo(() => ({ ...omit(merged, "size", "class") }));

  return (
    <div
      data-slot="card"
      data-size={merged.size}
      class={[clsx(classes, merged.class)]}
      {...others()}
    />
  );
};
