import { omit } from "solid-js";
import type { ProgressValueProps } from "./ProgressValue.types";
import { cn } from "~/utils";
import { classes } from "./ProgressValue.styles";
import { useProgressContext } from "../Progress";

export const ProgressValue = (props: ProgressValueProps) => {
  const { value } = useProgressContext();

  const others = omit(props, "class");

  return (
    <span
      data-slot="progress-value"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {value()}%
    </span>
  );
};
