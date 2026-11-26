import { createUniqueId, onCleanup, onSettled, omit } from "solid-js";
import { clsx } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerDescriptionProps } from "./DrawerDescription.types";

export function DrawerDescription(props: DrawerDescriptionProps) {
  const ctx = useDrawerContext("DrawerDescription");
  const rest = omit(props, "class");
  const id = `drawer-description-${createUniqueId()}`;

  onSettled(() => {
    ctx.setDescriptionId(id);
    onCleanup(() => ctx.setDescriptionId(undefined));
  });

  return (
    <p
      {...rest}
      id={id}
      data-slot="drawer-description"
      class={[clsx("text-sm text-balance text-muted-foreground", props.class)]}
    />
  );
}
