import { createUniqueId, onSettled, omit } from "solid-js";
import { cn } from "~/utils";
import { useDialogContentContext } from "~/components/dialog";
import { classes } from "./SheetTitle.styles";
import type { SheetTitleProps } from "../sheet.types";

/** 通过 DialogContentContext 注入 id,供 DialogSurface 的 aria-labelledby 使用 */
export function SheetTitle(props: SheetTitleProps) {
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
      data-slot="sheet-title"
      class={[cn(classes, props.class)]}
      {...others}
    />
  );
}
