import { createUniqueId, onSettled, omit, createMemo } from "solid-js";
import type { DialogDescriptionProps } from "./DialogDescription.types";
import { clsx } from "~/utils";
import { classes } from "./DialogDescription.styles";
import { useDialogContentContext } from "../DialogContent";

export const DialogDescription = (props: DialogDescriptionProps) => {
  const { setDescriptionID } = useDialogContentContext();

  const others = createMemo(() => ({ ...omit(props, "class") }));

  const id = createUniqueId();

  // 条件卸载描述时清掉自己写入的 id，避免 aria-describedby 悬空。
  onSettled(() => {
    setDescriptionID(id);
    return () => setDescriptionID(undefined);
  });

  return (
    <p
      id={id}
      data-slot="dialog-description"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};
