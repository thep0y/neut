import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import classes from "./CardDescription.styles";
import type { CardDescriptionProps } from "./CardDescription.types";

export const CardDescription = (props: CardDescriptionProps) => {
  const rest = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      data-slot="card-description"
      class={[clsx(classes, props.class)]}
      {...rest()}
    />
  );
};
