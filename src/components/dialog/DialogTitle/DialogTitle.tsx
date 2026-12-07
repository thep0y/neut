import { createUniqueId, onSettled, omit } from "solid-js";
import type { DialogTitleProps } from "./DialogTitle.types";
import { cn } from "~/utils";
import { classes } from "./DialogTitle.styles";
import { useDialogContentContext } from "../DialogContent";

export const DialogTitle = (props: DialogTitleProps) => {
  const { setTitleID } = useDialogContentContext();

  const others = omit(props, "class", "id");

  const id = createUniqueId();

  // 挂载后把 id 注册给 DialogSurface（Solid 2 不允许在组件 body 里直接写信号，
  // 用 onSettled 作为一次性的 setup/teardown）。
  onSettled(() => {
    setTitleID(id);
    return () => setTitleID(undefined);
  });

  return (
    <h2
      id={id}
      data-slot="dialog-title"
      class={[cn(classes, props.class)]}
      {...others}
    />
  );
};
