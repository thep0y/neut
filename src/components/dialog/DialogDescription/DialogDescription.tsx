import { createUniqueId, onCleanup, onSettled, omit } from "solid-js";
import type { DialogDescriptionProps } from "./DialogDescription.types";
import { clsx } from "~/utils";
import { classes } from "./DialogDescription.styles";
import { useDialogContentContext } from "../DialogContent";

export const DialogDescription = (props: DialogDescriptionProps) => {
  const { setDescriptionID } = useDialogContentContext();

  const others = omit(props, "class");

  const id = createUniqueId();

  onSettled(() => {
    setDescriptionID(id);
  });
  // 条件卸载描述时清掉自己写入的 id，避免 aria-describedby 悬空。
  onCleanup(() => setDescriptionID(undefined));

  return (
    <p
      id={id}
      data-slot="dialog-description"
      class={[clsx(classes, props.class)]}
      {...others}
    />
  );
};
