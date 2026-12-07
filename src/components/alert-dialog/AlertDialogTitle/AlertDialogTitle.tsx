import { createUniqueId, onSettled, omit } from "solid-js";
import type { AlertDialogTitleProps } from "./AlertDialogTitle.types";
import { cn } from "~/utils";
import classes from "./AlertDialogTitle.styles";
import { useDialogContentContext } from "~/components/dialog";

export const AlertDialogTitle = (props: AlertDialogTitleProps) => {
  const { setTitleID } = useDialogContentContext();

  const others = omit(props, "class", "id");

  const id = createUniqueId();

  onSettled(() => {
    setTitleID(id);
    return () => setTitleID(undefined);
  });

  return (
    <h2
      id={id}
      data-slot="alert-dialog-title"
      class={[cn(classes, props.class)]}
      {...others}
    />
  );
};
