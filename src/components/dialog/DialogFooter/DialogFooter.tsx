import { omit } from "solid-js";
import type { DialogFooterProps } from "./DialogFooter.types";
import { cn } from "~/utils";
import { classes } from "./DialogFooter.styles";

export const DialogFooter = (props: DialogFooterProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="dialog-footer"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};
