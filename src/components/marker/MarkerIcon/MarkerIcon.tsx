import { omit } from "solid-js";
import { cn } from "~/utils";
import type { MarkerIconProps } from "./MarkerIcon.types";

/** 装饰性图标槽，对辅助技术隐藏（aria-hidden） */
export function MarkerIcon(props: MarkerIconProps) {
  const rest = omit(props, "class", "children");
  return (
    <span
      {...rest}
      data-slot="marker-icon"
      aria-hidden="true"
      class={[
        cn("size-4 shrink-0 [&_svg:not([class*='size-'])]:size-4", props.class),
      ]}
    >
      {props.children}
    </span>
  );
}
