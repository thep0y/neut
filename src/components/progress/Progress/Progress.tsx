import { createSignal, omit } from "solid-js";
import { clamp } from "~/utils";
import type { ProgressProps } from "./Progress.types";
import { cn } from "~/utils";
import { classes } from "./Progress.styles";
import { ProgressTrack } from "../ProgressTrack";
import { ProgressIndicator } from "../ProgressIndicator";
import { ProgressContext } from "./Progress.context";

export const Progress = (props: ProgressProps) => {
  const others = omit(props, "value", "class", "children");
  const [labelIds, setLabelIds] = createSignal<string[]>([]);
  const registerLabel = (id: string) => {
    setLabelIds((prev) => [...prev, id]);
    return () => setLabelIds((prev) => prev.filter((value) => value !== id));
  };

  // 进度值对外限制在 0–100，避免负宽度或 aria-valuenow > max。
  const value = () => {
    const clamped = clamp(props.value, 0, 100);
    return Number.isNaN(clamped) ? 0 : clamped;
  };
  const labelledBy = () => {
    if (props["aria-labelledby"] !== undefined) return props["aria-labelledby"];
    if (props["aria-label"] !== undefined || labelIds().length === 0) {
      return undefined;
    }
    return labelIds().join(" ");
  };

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
      aria-labelledby={labelledBy()}
    >
      <ProgressContext
        value={{
          value,
          registerLabel,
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
