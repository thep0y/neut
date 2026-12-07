import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { callEventHandler, forwardRef } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerCloseProps } from "../Drawer/Drawer.types";

/** 关闭抽屉的按钮，默认渲染 Button */
export const DrawerClose = <T extends ValidComponent = typeof Button<"button">>(
  props: DrawerCloseProps<T>,
) => {
  const ctx = useDrawerContext("DrawerClose");
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );
  const others = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "onClick",
  );

  return (
    <Component
      {...others}
      ref={forwardRef(() => props.ref)}
      data-slot="drawer-close"
      onClick={(event: MouseEvent) => {
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        ctx.setOpen(false, "close-press", event);
      }}
    />
  );
};
