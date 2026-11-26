import { createUniqueId, onCleanup, onSettled, omit } from "solid-js";
import { clsx } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerTitleProps } from "./DrawerTitle.types";

export function DrawerTitle(props: DrawerTitleProps) {
  const ctx = useDrawerContext("DrawerTitle");
  const rest = omit(props, "class");
  const id = `drawer-title-${createUniqueId()}`;

  onSettled(() => {
    ctx.setTitleId(id);
    onCleanup(() => ctx.setTitleId(undefined));
  });

  return (
    <h2
      {...rest}
      id={id}
      data-slot="drawer-title"
      class={[
        clsx(
          "cn-font-heading text-base font-medium text-foreground",
          props.class,
        ),
      ]}
    />
  );
}
