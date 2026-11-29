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
  /** 关闭后是否把焦点还给触发器，默认 true */
  finalFocus?: boolean;
  [key: string]: any;
}
