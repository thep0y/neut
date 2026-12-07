import { omit } from "solid-js";
import { Separator } from "~/components/separator";
import { cn } from "~/utils";
import classes from "./ButtonGroupSeparator.styles";
import type { ButtonGroupSeparatorProps } from "./ButtonGroupSeparator.types";

export const ButtonGroupSeparator = (props: ButtonGroupSeparatorProps) => {
  const orientation = () => props.orientation ?? "vertical";
  const others = omit(props, "orientation", "class");

  return (
    <Separator
      {...others}
      data-slot="button-group-separator"
      orientation={orientation()}
      class={cn(classes, props.class)}
    />
  );
};
