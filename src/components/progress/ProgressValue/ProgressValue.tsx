import { omit, createMemo } from "solid-js";
import type { ProgressValueProps } from "./ProgressValue.types";
import { clsx } from "~/utils";
import { classes } from "./ProgressValue.styles";
import { useProgressContext } from "../Progress";

export const ProgressValue = (props: ProgressValueProps) => {
  const { value } = useProgressContext();

  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <span
      data-slot="progress-value"
      class={[clsx(classes, props.class)]}
      {...others()}
    >
      {value()}%
    </span>
  );
};
