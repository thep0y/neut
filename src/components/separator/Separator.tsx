import { omit } from "solid-js";
import { cn } from "~/utils";
import { classes } from "./Separator.styles";
import type { SeparatorProps } from "./Separator.types";

export const Separator = (props: SeparatorProps) => {
  const orientation = () => props.orientation ?? "horizontal";
  const decorative = () => props.decorative ?? false;
  const others = omit(
    props,
    "orientation",
    "decorative",
    "aria-orientation",
    "class",
  );

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: role 为 separator 时支持 aria-orientation
    <div
      data-slot="separator"
      role={decorative() ? "none" : "separator"}
      aria-orientation={decorative() ? undefined : orientation()}
      data-orientation={orientation()}
      data-horizontal={orientation() === "horizontal" ? "" : undefined}
      data-vertical={orientation() === "vertical" ? "" : undefined}
      class={[cn(classes, props.class)]}
      {...others}
    />
  );
};
