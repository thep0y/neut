import { omit } from "solid-js";
import type { DialogHeaderProps } from "./DialogHeader.types";
import { cn } from "~/utils";
import { classes } from "./DialogHeader.styles";

export const DialogHeader = (props: DialogHeaderProps) => {
  const others = omit(props, "class");

  return (
    <div
      data-slot="dialog-header"
      class={[cn(classes, props.class)]}
      {...others}
    />
  );
};
