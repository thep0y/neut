import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type DropdownMenuItemVariant = "default" | "destructive";

export type DropdownMenuItemProps = Omit<
  HTMLAttributes<"div">,
  "onClick" | "children"
> & {
  children?: JSX.Element;
  inset?: boolean;
  variant?: DropdownMenuItemVariant;
  disabled?: boolean;
  label?: string;
  closeOnClick?: boolean;
  onClick?: (event: MouseEvent) => void;
};
