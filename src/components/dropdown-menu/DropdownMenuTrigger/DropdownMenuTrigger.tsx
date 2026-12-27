import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { Button } from "~/components/button";
import {
  callEventHandler,
  cn,
  mergeRefs,
  dataBoolean,
  forwardRef,
} from "~/utils";
import { useDropdownMenuTrigger } from "./useDropdownMenuTrigger";
import type { DropdownMenuTriggerProps } from "./DropdownMenuTrigger.types";

/** 默认渲染 Button；点击或方向键/Enter/Space 打开菜单 */
export const DropdownMenuTrigger = <
  T extends ValidComponent = typeof Button<"button">,
>(
  props: DropdownMenuTriggerProps<T>,
) => {
  const ownDisabled = () => Boolean((props as { disabled?: boolean }).disabled);
  const { ctx, handleClick, handleKeyDown } =
    useDropdownMenuTrigger(ownDisabled);
  const Component = dynamic(
    () => (props.component as ValidComponent) ?? Button<"button">,
  );
  const rest = omit(
    props as unknown as Record<string, unknown>,
    "component",
    "onClick",
    "onKeyDown",
  );

  return (
    <Component
      {...rest}
      ref={mergeRefs(
        (el: Element) => ctx.setTrigger(el as HTMLElement),
        forwardRef(() => props.ref),
      )}
      onClick={(event: MouseEvent) => {
        callEventHandler(props.onClick, event);
        if (!event.defaultPrevented) handleClick(event);
      }}
      onKeyDown={(event: KeyboardEvent) => {
        callEventHandler(props.onKeyDown, event);
        if (!event.defaultPrevented) handleKeyDown(event);
      }}
      disabled={ctx.disabled() || ownDisabled()}
      id={(props as { id?: string }).id ?? ctx.triggerId}
      data-slot="dropdown-menu-trigger"
      aria-haspopup="menu"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.contentId : undefined}
      data-state={ctx.open() ? "open" : "closed"}
      data-popup-open={ctx.open() ? "" : undefined}
      class={cn(props.class)}
    />
  );
};
