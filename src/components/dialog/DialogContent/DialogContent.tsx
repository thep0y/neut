import { Show, omit, createMemo } from "solid-js";
import type { DialogContentProps } from "./DialogContent.types";
import { clsx, mergeDefaults } from "~/utils";
import { classes } from "./DialogContent.styles";
import { DialogSurface } from "../DialogSurface";
import { DialogClose } from "../DialogClose";

export const DialogContent = (props: DialogContentProps) => {
  const merged = mergeDefaults({ showCloseButton: true } as const, props);

  const others = createMemo(() => ({
    ...omit(merged, "showCloseButton", "class", "children"),
  }));

  return (
    <DialogSurface
      {...others()}
      role="dialog"
      data-slot="dialog-content"
      class={[clsx(classes, merged.class)]}
      children={() => [
        merged.children,
        <Show when={merged.showCloseButton}>
          <DialogClose />
        </Show>,
      ]}
    />
  );
};
