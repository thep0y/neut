import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import {
  callEventHandler,
  createRefEffect,
  dataBoolean,
  forwardRef,
  mergeRefs,
} from "~/utils";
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
    ctx.setTrigger(el as HTMLElement);
    return () => {
      // 多个 Trigger 交替挂载时，旧实例卸载不能清掉新实例注册的元素。
      if (ctx.trigger() === el) ctx.setTrigger(undefined);
    };
  };
  const attachRef = createRefEffect(attach);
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
      ref={mergeRefs(
        forwardRef(() => props.ref),
        attachRef,
      )}
      data-slot="drawer-trigger"
      onClick={(event: MouseEvent) => {
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        if (!ctx.open()) ctx.setOpen(true, "trigger-press", event);
      }}
      aria-haspopup="dialog"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
    />
  );
};
