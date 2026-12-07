import { createUniqueId, onSettled, omit } from "solid-js";
import { cn } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerDescriptionProps } from "./DrawerDescription.types";

export function DrawerDescription(props: DrawerDescriptionProps) {
  const ctx = useDrawerContext("DrawerDescription");
  const rest = omit(props, "class", "children");
  const id = `drawer-description-${createUniqueId()}`;

  onSettled(() => {
    ctx.setDescriptionId(id);
    return () => ctx.setDescriptionId(undefined);
  });

  return (
    <p
      {...rest}
      id={id}
      data-slot="drawer-description"
      class={[cn("text-sm text-balance text-muted-foreground", props.class)]}
    >
      {props.children}
    </p>
  );
}
