import { omit } from "solid-js";
import type { ProgressLabelProps } from "./ProgressLabel.types";
import { cn } from "~/utils";
import { classes } from "./ProgressLabel.styles";

export const ProgressLabel = (props: ProgressLabelProps) => {
  const others = omit(props, "class", "children");

  return (
    <span
      data-slot="progress-label"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </span>
  );
};
