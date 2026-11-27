import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import { createRefEffect, mergeRefs, dataBoolean, forwardRef } from "~/utils";
import { useDrawerContext } from "../Drawer/Drawer.context";
import type { DrawerTriggerProps } from "../Drawer/Drawer.types";

/** 打开抽屉的触发器，默认渲染 Button，可多态替换 */
export const DrawerTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: DrawerTriggerProps<T>,
) => {
  const ctx = useDrawerContext("DrawerTrigger");

  const attach = (el: Element) => {
    const onClick = () => {
      if (!ctx.open()) ctx.setOpen(true, "trigger-press");
    };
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
        (el: Element) => ctx.setTrigger(el as HTMLElement),
        forwardRef(() => props.ref),
        attachRef,
      )}
      data-slot="drawer-trigger"
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
    />
  );
};
