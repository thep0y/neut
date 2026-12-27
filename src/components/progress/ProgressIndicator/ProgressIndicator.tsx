import { omit } from "solid-js";
import type { ProgressIndicatorProps } from "./ProgressIndicator.types";
import { cn } from "~/utils";
import { classes } from "./ProgressIndicator.styles";
import { useProgressContext } from "../Progress";

export const ProgressIndicator = (props: ProgressIndicatorProps) => {
  const { value } = useProgressContext();

  const others = omit(props, "class", "style");

  return (
    <div
      data-slot="progress-indicator"
      class={[cn(classes, "inset-s-0 h-[inherit]", props.class)]}
      data-progressing={value() > 0 && value() < 100 ? "" : undefined}
      style={{ ...props.style, width: `${value()}%` }}
      {...others}
    />
  );
};
