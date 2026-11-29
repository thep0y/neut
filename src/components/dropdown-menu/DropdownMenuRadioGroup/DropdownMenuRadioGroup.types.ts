import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";
import type { ContextMenuChangeEventDetails } from "~/components/context-menu/context-menu.types";

export type DropdownMenuRadioGroupProps = Omit<
  HTMLAttributes<"div">,
  "children" | "value" | "defaultValue"
> & {
  children?: JSX.Element;
  value?: string;
  defaultValue?: string;
  onValueChange?: (
    value: string,
    eventDetails: ContextMenuChangeEventDetails,
  ) => void;
  disabled?: boolean;
};
