import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";

import { useTooltipTrigger } from "./useTooltipTrigger";
import type { TooltipTriggerProps } from "./TooltipTrigger.types";

import { Button } from "~/components/button";
import { createRefEffect, mergeRefs, forwardRef } from "~/utils";

export const TooltipTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: TooltipTriggerProps<T>,
) => {
  const { ctx, attachListeners } = useTooltipTrigger();
  const attachRef = createRefEffect(attachListeners);
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );

  return (
    <Component
      {...omit(props, "component")}
      ref={mergeRefs(
        ctx.setReference,
        forwardRef(() => props.ref),
        attachRef,
      )}
      aria-describedby={
        [
          (props as { "aria-describedby"?: string })["aria-describedby"],
          ctx.open() ? ctx.contentId : undefined,
        ]
          .filter((id): id is string => typeof id === "string" && id.length > 0)
          .join(" ") || undefined
      }
      // 默认渲染 <Button> 时不要传 data-slot（传 undefined 会把 Button 自己写的
      // data-slot="button" 覆盖掉）；换成自定义 component 且调用方没给 slot 时
      // 才补 tooltip-trigger（SidebarMenuButton 这类会自带 data-slot）。
      {...(props.component &&
      (props as { "data-slot"?: string })["data-slot"] === undefined
        ? { "data-slot": "tooltip-trigger" }
        : {})}
      data-state={ctx.open() ? "open" : "closed"}
      // data-disabled={props.disabled ? "" : undefined}
    />
  );
};
