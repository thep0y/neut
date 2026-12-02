import type { VariantProps } from "class-variance-authority";
import type { toggleVariants } from "./Toggle.styles";
import type { ChangeEventDetails } from "~/utils";
import type { ComponentProps } from "@solidjs/web";

export type ToggleChangeReason = "press";
export type ToggleChangeEventDetails = ChangeEventDetails<ToggleChangeReason>;

export interface ToggleProps
  extends ComponentProps<"button">,
    VariantProps<typeof toggleVariants> {
  /** 受控按下状态；不传则内部自管理 */
  pressed?: boolean;
  /** 非受控模式下的初始按下状态 */
  defaultPressed?: boolean;
  /** 按下状态变化；第二参对齐 Base UI 的 ChangeEventDetails */
  onPressedChange?: (
    pressed: boolean,
    details: ToggleChangeEventDetails,
  ) => void;
  /** 在 ToggleGroup 中使用的唯一值 */
  value?: string;
}
