import type { DialogSurfaceProps } from "~/components/dialog";
import type { BaseProps } from "~/types";

/**
 * AlertDialogContent 复用 DialogSurface 的浮层能力（Portal + Overlay + 定位），
 * 因此保留 `overlayClass` 等透传能力；AlertDialog 必须显式选择，
 * 遮罩点击关闭恒为关闭，不向调用方暴露 `dismissOnOverlayClick`。
 */
export type AlertDialogContentProps = Omit<
  DialogSurfaceProps,
  "dismissOnOverlayClick"
> &
  BaseProps & {
    size?: "default" | "sm";
  };
