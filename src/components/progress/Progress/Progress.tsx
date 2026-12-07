import { omit } from "solid-js";
import { clamp } from "~/utils";
import type { ProgressProps } from "./Progress.types";
import { cn } from "~/utils";
import { classes } from "./Progress.styles";
import { ProgressTrack } from "../ProgressTrack";
import { ProgressIndicator } from "../ProgressIndicator";
import { ProgressContext } from "./Progress.context";

export const Progress = (props: ProgressProps) => {
  const others = omit(props, "value", "class", "children");

  // 进度值对外限制在 0–100，避免负宽度或 aria-valuenow > max。
  const value = () => clamp(props.value, 0, 100);

  return (
    <div
      data-slot="progress"
      aria-valuemax="100"
      aria-valuemin="0"
      aria-valuenow={value()}
      aria-valuetext={`${value()}%`}
      role="progressbar"
      data-progressing={value() > 0 && value() < 100 ? "" : undefined}
      class={[cn(classes, props.class)]}
      {...others}
    >
      <ProgressContext
        value={{
          value,
        }}
      >
        {props.children}
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </ProgressContext>
    </div>
  );
};
