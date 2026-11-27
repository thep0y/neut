import { createUniqueId, onSettled, omit, createMemo } from "solid-js";
import type { AlertDialogDescriptionProps } from "./AlertDialogDescription.types";
import { clsx } from "~/utils";
import classes from "./AlertDialogDescription.styles";
import { useDialogContentContext } from "~/components/dialog";

export const AlertDialogDescription = (props: AlertDialogDescriptionProps) => {
  const { setDescriptionID } = useDialogContentContext();

  const others = createMemo(() => ({ ...omit(props, "class") }));

  const id = createUniqueId();

  onSettled(() => {
    setDescriptionID(id);
    return () => setDescriptionID(undefined);
  });

  return (
    <p
      id={id}
      data-slot="alert-dialog-description"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
