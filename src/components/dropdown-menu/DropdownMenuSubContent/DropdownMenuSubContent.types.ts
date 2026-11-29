import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";
import type {
  ContextMenuAlign,
  ContextMenuSide,
} from "~/components/context-menu/context-menu.types";

export type DropdownMenuSubContentProps = Omit<
  HTMLAttributes<"div">,
  "children" | "onKeyDown" | "onPointerEnter" | "onPointerLeave"
> & {
  children?: JSX.Element;
  side?: ContextMenuSide;
  align?: ContextMenuAlign;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  onKeyDown?: (event: KeyboardEvent) => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
};
