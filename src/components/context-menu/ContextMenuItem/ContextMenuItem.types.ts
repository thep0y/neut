import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type ContextMenuItemVariant = "default" | "destructive";

/** ContextMenuItem props,对齐 Base UI `ContextMenu.Item`。 */
export type ContextMenuItemProps = Omit<
  HTMLAttributes<"div">,
  "onClick" | "children"
> & {
  children?: JSX.Element;
  inset?: boolean;
  variant?: ContextMenuItemVariant;
  disabled?: boolean;
  label?: string;
  closeOnClick?: boolean;
  onClick?: (event: MouseEvent) => void;
};
