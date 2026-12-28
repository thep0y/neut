import { createEffect, createUniqueId, omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";
import { usePopoverContext } from "../Popover";

export function PopoverDescription(props: ComponentProps<"div">) {
  const { setDescriptionId } = usePopoverContext("PopoverDescription");
  const rest = omit(props, "class", "children", "id");
  // 同 PopoverTitle：id 是响应式 accessor，变化/卸载时同步 ctx 的 descriptionId。
  const generatedId = `popover-description-${createUniqueId()}`;
  const id = () => props.id || generatedId;

  createEffect(
    () => id(),
    (value) => {
      setDescriptionId(value);
      return () => setDescriptionId(undefined);
    },
  );

  return (
    <div
      id={id()}
      data-slot="popover-description"
      class={cn("text-muted-foreground", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}
