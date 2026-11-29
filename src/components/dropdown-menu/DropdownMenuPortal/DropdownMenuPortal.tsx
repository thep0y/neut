import { DropdownMenuPortalContext } from "./DropdownMenuPortal.context";
import type { DropdownMenuPortalProps } from "./DropdownMenuPortal.types";

/**
 * 菜单浮层的 Portal 配置：不渲染 wrapper DOM，只把 `container` 传给内部
 * DropdownMenuContent，由它的 Portal 真正挂载。这样既不会多一层 body>div，
 * 也支持自定义挂载容器。
 */
export const DropdownMenuPortal = (props: DropdownMenuPortalProps) => (
  <DropdownMenuPortalContext value={props.container ?? null}>
    {props.children}
  </DropdownMenuPortalContext>
);
