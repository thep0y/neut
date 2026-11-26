import { omit } from "solid-js";
import type { ProgressProps } from "./Progress.types";
import { clsx } from "~/utils";
import { classes } from "./Progress.styles";
import { ProgressTrack } from "../ProgressTrack";
import { ProgressIndicator } from "../ProgressIndicator";
import { ProgressContext } from "./Progress.context";

export const Progress = (props: ProgressProps) => {
  const others = omit(props, "value", "class", "children");

  const value = () => props.value;

  return (
    <div
      data-slot="progress"
      aria-valuemax="100"
      aria-valuemin="0"
      aria-valuenow={props.value}
      aria-valuetext={`${props.value}%`}
      role="progressbar"
      data-progressing={(props.value > 0 && props.value < 100 === undefined ? undefined : typeof props.value > 0 && props.value < 100 === "boolean" ? (props.value > 0 && props.value < 100 ? "true" : "false") : props.value > 0 && props.value < 100)}
      class={[clsx(classes, props.class)]}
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
      <span
        role="presentation"
        class="[clip-path:inset(50%)] overflow-hidden whitespace-nowrap border-0 p-0 size-px -m-px fixed top-0 left-0"
      >
        x
      </span>
    </div>
  );
};
