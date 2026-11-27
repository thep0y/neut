import { omit, createMemo } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { clsx } from "~/utils";
import type { AttachmentTriggerProps } from "./AttachmentTrigger.types";

/**
 * 覆盖整张卡片的触发器（默认渲染 <button>），位于操作区之下，
 * 因此操作按钮仍可独立点击/聚焦；可通过 `component` 换成 <a> 等。
 */
export const AttachmentTrigger = <T extends ValidComponent = "button">(
  props: AttachmentTriggerProps<T>,
) => {
  // class / classList 必须先摘出来：若直接 `{...props}` 再写 to显式 class，
  // Solid 会用 node.className = value 把 classList 加上的类整体覆盖掉。
  const others = createMemo(() => ({
    ...omit(props as AttachmentTriggerProps, "component", "class"),
  }));
  const component =
    ((props as AttachmentTriggerProps).component as ValidComponent) ?? "button";
  const type =
    component === "button"
      ? ((props as { type?: "button" | "submit" | "reset" }).type ?? "button")
      : undefined;
  const Component = dynamic(() => component);

  return (
    <Component
      {...others()}
      type={type}
      data-slot="attachment-trigger"
      class={[
        clsx(
          "absolute inset-0 z-10 outline-none",
          (props as AttachmentTriggerProps).class,
        ),
      ]}
    />
  );
};
