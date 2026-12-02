import { merge } from "solid-js";
import { Separator } from "~/components/separator";
import { cn } from "~/utils";
import classes from "./ButtonGroupSeparator.styles";
import type { ButtonGroupSeparatorProps } from "./ButtonGroupSeparator.types";

export const ButtonGroupSeparator = (props: ButtonGroupSeparatorProps) => {
  const merged = merge({ orientation: "vertical" } as const, props);

  return (
    <Separator
      {...merged}
      data-slot="button-group-separator"
      orientation={merged.orientation}
      class={cn(classes, merged.class)}
    />
  );
};
