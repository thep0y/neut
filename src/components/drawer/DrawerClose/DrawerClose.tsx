import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { createRefEffect, mergeRefs, forwardRef } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerCloseProps } from "../Drawer/Drawer.types";

/** 关闭抽屉的按钮，默认渲染 Button */
export const DrawerClose = <T extends ValidComponent = typeof Button<"button">>(
  props: DrawerCloseProps<T>,
) => {
  const ctx = useDrawerContext("DrawerClose");

  const attach = (el: Element) => {
    const onClick = () => ctx.setOpen(false, "close-press");
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  };
  const attachRef = createRefEffect(attach);
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );

  return (
    <Component
      {...omit(props, "component")}
      ref={mergeRefs(
        forwardRef(() => props.ref),
        attachRef,
      )}
      data-slot="drawer-close"
    />
  );
};
