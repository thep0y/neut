import { createUniqueId, omit, onSettled } from "solid-js";
import type { ProgressLabelProps } from "./ProgressLabel.types";
import { cn } from "~/utils";
import { classes } from "./ProgressLabel.styles";
import { useProgressContext } from "../Progress";

export const ProgressLabel = (props: ProgressLabelProps) => {
  const progress = useProgressContext("ProgressLabel");
  const generatedId = createUniqueId();
  const id = () => props.id || generatedId;
  const others = omit(props, "class", "children", "id");
  onSettled(() => progress.registerLabel(id()));

  return (
    <span
      data-slot="progress-label"
      id={id()}
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </span>
  );
};
