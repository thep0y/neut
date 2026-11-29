import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type DropdownMenuSubTriggerProps = Omit<
  HTMLAttributes<"div">,
  "onClick" | "children"
> & {
  children?: JSX.Element;
  inset?: boolean;
  disabled?: boolean;
  label?: string;
  openOnHover?: boolean;
  delay?: number;
  closeDelay?: number;
  onClick?: (event: MouseEvent) => void;
};
