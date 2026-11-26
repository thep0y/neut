import {
  createUniqueId,
  onCleanup,
  onSettled,
  omit,
  createMemo,
} from "solid-js";
import { clsx } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerDescriptionProps } from "./DrawerDescription.types";

export function DrawerDescription(props: DrawerDescriptionProps) {
  const ctx = useDrawerContext("DrawerDescription");
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  const id = `drawer-description-${createUniqueId()}`;

  onSettled(() => {
    const cleanupFns: (() => void)[] = [];
    ctx.setDescriptionId(id);
    cleanupFns.push(() => ctx.setDescriptionId(undefined));

    return () => {
      for (const cleanup of cleanupFns) cleanup();
    };
  });

  return (
    <p
      {...rest()}
      id={id}
      data-slot="drawer-description"
      class={[clsx("text-sm text-balance text-muted-foreground", props.class)]}
    />
  );
}
