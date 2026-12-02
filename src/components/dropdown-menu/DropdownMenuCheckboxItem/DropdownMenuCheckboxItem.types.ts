import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";
import type { ContextMenuChangeEventDetails } from "~/components/context-menu/context-menu.types";

export type DropdownMenuCheckboxItemProps = Omit<
  HTMLAttributes<"div">,
  "onClick" | "children"
> & {
  children?: JSX.Element;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (
    checked: boolean,
    eventDetails: ContextMenuChangeEventDetails,
  ) => void;
  disabled?: boolean;
  inset?: boolean;
  label?: string;
  closeOnClick?: boolean;
  onClick?: (event: MouseEvent) => void;
};
