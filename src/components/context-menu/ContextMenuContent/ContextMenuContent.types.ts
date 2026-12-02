import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";
import type { ContextMenuAlign, ContextMenuSide } from "../context-menu.types";

export type ContextMenuContentProps = Omit<
  HTMLAttributes<"div">,
  "children" | "onKeyDown"
> & {
  children?: JSX.Element;
  side?: ContextMenuSide;
  align?: ContextMenuAlign;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  finalFocus?: boolean;
  onKeyDown?: (event: KeyboardEvent) => void;
};
