import { Show, omit } from "solid-js";
import type { DialogContentProps } from "./DialogContent.types";
import { cn } from "~/utils";
import { classes } from "./DialogContent.styles";
import { DialogSurface } from "../DialogSurface";
import { DialogClose } from "../DialogClose";

export const DialogContent = (props: DialogContentProps) => {
  // 显式 undefined 不能被 merge 当成默认值覆盖；用 ?? 归一。
  const showCloseButton = () => props.showCloseButton ?? true;

  const others = omit(props, "showCloseButton", "class", "children");

  return (
    <DialogSurface
      {...others}
      role="dialog"
      data-slot="dialog-content"
      class={[cn(classes, props.class)]}
      children={() => [
        props.children,
        <Show when={showCloseButton()}>
          <DialogClose />
        </Show>,
      ]}
    />
  );
};
