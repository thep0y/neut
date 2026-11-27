import { createUniqueId, onSettled, omit, createMemo } from "solid-js";
import type { AlertDialogTitleProps } from "./AlertDialogTitle.types";
import { clsx } from "~/utils";
import classes from "./AlertDialogTitle.styles";
import { useDialogContentContext } from "~/components/dialog";

export const AlertDialogTitle = (props: AlertDialogTitleProps) => {
  const { setTitleID } = useDialogContentContext();

  const others = createMemo(() => ({ ...omit(props, "class") }));

  const id = createUniqueId();

  onSettled(() => {
    setTitleID(id);
    return () => setTitleID(undefined);
  });

  return (
    <h2
      id={id}
      data-slot="alert-dialog-title"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
