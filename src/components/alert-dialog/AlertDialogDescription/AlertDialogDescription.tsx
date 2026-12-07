import { createUniqueId, onSettled, omit } from "solid-js";
import type { AlertDialogDescriptionProps } from "./AlertDialogDescription.types";
import { cn } from "~/utils";
import classes from "./AlertDialogDescription.styles";
import { useDialogContentContext } from "~/components/dialog";

export const AlertDialogDescription = (props: AlertDialogDescriptionProps) => {
  const { setDescriptionID } = useDialogContentContext();

  const others = omit(props, "class", "children", "id");

  const id = createUniqueId();

  onSettled(() => {
    setDescriptionID(id);
    return () => setDescriptionID(undefined);
  });

  return (
    <p
      id={id}
      data-slot="alert-dialog-description"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </p>
  );
};
