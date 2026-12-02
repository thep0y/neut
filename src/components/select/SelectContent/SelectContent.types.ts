import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";
import type { Alignment, Placement, Side } from "~/lib";

/** 物理方向 + Base UI 的逻辑方向。 */
export type SelectSide = Side | "inline-start" | "inline-end";

/** 对齐方式；“center”等价于不带 align 后缀的 placement */
export type SelectAlign = Alignment | "center";

export type SelectContentProps = Omit<HTMLAttributes<"div">, "children"> & {
  children?: JSX.Element;
  side?: SelectSide;
  align?: SelectAlign;
  sideOffset?: number;
  alignOffset?: number;
  alignItemWithTrigger?: boolean;
  collisionPadding?: number;
  /** @deprecated 使用 side + align 组合。保留为兼容别名，1.0 移除。 */
  placement?: Placement;
  deferItems?: boolean;
};
