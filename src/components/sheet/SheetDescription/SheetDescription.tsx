import { createUniqueId, onSettled, omit } from "solid-js";
import { clsx } from "~/utils";
import { useDialogContentContext } from "~/components/dialog";
import { classes } from "./SheetDescription.styles";
import type { SheetDescriptionProps } from "../sheet.types";

export function SheetDescription(props: SheetDescriptionProps) {
  const { setDescriptionID } = useDialogContentContext();
  const others = omit(props, "class");
  const id = createUniqueId();

  onSettled(() => {
    setDescriptionID(id);
    return () => setDescriptionID(undefined);
  });

  return (
    <p
      id={id}
      data-slot="sheet-description"
      class={[clsx(classes, props.class)]}
      {...others}
    />
  );
}
