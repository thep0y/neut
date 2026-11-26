import { createUniqueId, onCleanup, omit, createMemo } from "solid-js";
import type { DialogTitleProps } from "./DialogTitle.types";
import { clsx } from "~/utils";
import { classes } from "./DialogTitle.styles";
import { useDialogContentContext } from "../DialogContent";

export const DialogTitle = (props: DialogTitleProps) => {
  const { setTitleID } = useDialogContentContext();

  const others = createMemo(() => ({ ...omit(props, "class") }));

  const id = createUniqueId();

  queueMicrotask(() => setTitleID(id));
  onCleanup(() => queueMicrotask(() => setTitleID(undefined)));

  return (
    <h2
      id={id}
      data-slot="dialog-title"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
