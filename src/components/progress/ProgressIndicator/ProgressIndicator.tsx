import { omit } from "solid-js";
import type { ProgressIndicatorProps } from "./ProgressIndicator.types";
import { clsx } from "~/utils";
import { classes } from "./ProgressIndicator.styles";
import { useProgressContext } from "../Progress";

export const ProgressIndicator = (props: ProgressIndicatorProps) => {
  const { value } = useProgressContext();

  const others = omit(props, "class");

  return (
    <div
      data-slot="progress-indicator"
      class={[clsx(classes, "inset-s-0 h-[inherit]", props.class)]}
      data-progressing={(value() > 0 && value() < 100 === undefined ? undefined : typeof value() > 0 && value() < 100 === "boolean" ? (value() > 0 && value() < 100 ? "true" : "false") : value() > 0 && value() < 100)}
      style={{ width: `${value()}%` }}
      {...others}
    />
  );
};
