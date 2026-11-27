import { createUniqueId, onCleanup, omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { useDialogContentContext } from "~/components/dialog";
import { classes } from "./SheetTitle.styles";
import type { SheetTitleProps } from "../sheet.types";

/** 通过 DialogContentContext 注入 id,供 DialogSurface 的 aria-labelledby 使用 */
export function SheetTitle(props: SheetTitleProps) {
  const { setTitleID } = useDialogContentContext();
  const others = createMemo(() => ({ ...omit(props, "class") }));
  const id = createUniqueId();

  queueMicrotask(() => setTitleID(id));
  onCleanup(() => queueMicrotask(() => setTitleID(undefined)));

  return (
    <h2
      id={id}
      data-slot="sheet-title"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
}
