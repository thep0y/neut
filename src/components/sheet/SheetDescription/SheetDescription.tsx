import { createUniqueId, onCleanup, omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { useDialogContentContext } from "~/components/dialog";
import { classes } from "./SheetDescription.styles";
import type { SheetDescriptionProps } from "../sheet.types";

export function SheetDescription(props: SheetDescriptionProps) {
  const { setDescriptionID } = useDialogContentContext();
  const others = createMemo(() => ({ ...omit(props, "class") }));
  const id = createUniqueId();

  queueMicrotask(() => setDescriptionID(id));
  onCleanup(() => queueMicrotask(() => setDescriptionID(undefined)));

  return (
    <p
      id={id}
      data-slot="sheet-description"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
}
