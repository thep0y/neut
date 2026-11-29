import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type DropdownMenuRadioItemProps = Omit<
  HTMLAttributes<"div">,
  "onClick" | "children"
> & {
  children?: JSX.Element;
  value: string;
  disabled?: boolean;
  inset?: boolean;
  label?: string;
  closeOnClick?: boolean;
  onClick?: (event: MouseEvent) => void;
};
