import type { ParentProps } from "solid-js";
import type { BaseProps } from "~/types";
import type {
  ContextMenuAlign,
  ContextMenuSide,
} from "~/components/context-menu/context-menu.types";
import type { JSX } from "@solidjs/web";

export interface DropdownMenuContentProps extends BaseProps, ParentProps {
  side?: ContextMenuSide;
  align?: ContextMenuAlign;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  onKeyDown?: (e: KeyboardEvent) => void;
  style?: JSX.CSSProperties;
  [key: string]: any;
}
