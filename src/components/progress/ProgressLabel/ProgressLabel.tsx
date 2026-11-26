import { omit, createMemo } from "solid-js";
import type { ProgressLabelProps } from "./ProgressLabel.types";
import { clsx } from "~/utils";
import { classes } from "./ProgressLabel.styles";

export const ProgressLabel = (props: ProgressLabelProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <span
      data-slot="progress-label"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
