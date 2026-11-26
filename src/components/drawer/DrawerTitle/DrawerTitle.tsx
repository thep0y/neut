import {
  createUniqueId,
  onCleanup,
  onSettled,
  omit,
  createMemo,
} from "solid-js";
import { clsx } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerTitleProps } from "./DrawerTitle.types";

export function DrawerTitle(props: DrawerTitleProps) {
  const ctx = useDrawerContext("DrawerTitle");
  const rest = createMemo(() => ({ ...omit(props, "class") }));
  const id = `drawer-title-${createUniqueId()}`;

  onSettled(() => {
    const cleanupFns: (() => void)[] = [];
    ctx.setTitleId(id);
    cleanupFns.push(() => ctx.setTitleId(undefined));

    return () => {
      for (const cleanup of cleanupFns) cleanup();
    };
  });

  return (
    <h2
      {...rest()}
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
