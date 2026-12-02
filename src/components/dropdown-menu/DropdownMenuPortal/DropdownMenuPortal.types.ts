import type { ParentProps } from "solid-js";

export interface DropdownMenuPortalProps extends ParentProps {
  /** Portal 内容挂载的容器，默认 body */
  container?: HTMLElement;
}
