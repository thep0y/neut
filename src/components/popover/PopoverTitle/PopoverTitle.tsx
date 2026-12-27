import { createUniqueId, omit, onSettled } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";
import { usePopoverContext } from "../Popover";

export function PopoverTitle(props: ComponentProps<"div">) {
  const { setTitleId } = usePopoverContext("PopoverTitle");
  const rest = omit(props, "class", "children", "id");
  const id = props.id || `popover-title-${createUniqueId()}`;

  onSettled(() => {
    setTitleId(id);
    return () => setTitleId(undefined);
  });

  return (
    <div
      id={id}
      data-slot="popover-title"
      class={cn("font-medium", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}
