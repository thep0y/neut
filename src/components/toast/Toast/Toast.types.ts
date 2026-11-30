import type { JSX } from "@solidjs/web";

export type ToastTypes =
  | "success"
  | "info"
  | "warning"
  | "error"
  | "loading"
  | "default";

/**
 * 表面样式：
 * - `popover`（默认）：shadcn 默认样式，popover 底 + popover-foreground 文字，只有图标染色；
 * - `semantic`：当前风格，把 10% 状态色混进 popover 做浅底，标题跟随语义色；
 * - `colored`：实色状态底 + 对应的 `*-foreground` 文字（Sonner richColors 那种）。
 */
export type ToastVariant = "popover" | "semantic" | "colored";

export type Position =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "top-center"
  | "bottom-center";

export type Theme = "light" | "dark";
export type SwipeDirection = "top" | "right" | "bottom" | "left";

export interface Action {
  label: JSX.Element;
  onClick: JSX.EventHandler<HTMLButtonElement, MouseEvent>;
  actionButtonStyle?: JSX.CSSProperties;
}

export interface ToastIcons {
  success?: JSX.Element;
  info?: JSX.Element;
  warning?: JSX.Element;
  error?: JSX.Element;
  loading?: JSX.Element;
  close?: JSX.Element;
}

export interface ToastClassnames {
  toast?: string;
  title?: string;
  description?: string;
  loader?: string;
  cancelButton?: string;
  actionButton?: string;
  closeButton?: string;
  success?: string;
  error?: string;
  info?: string;
  warning?: string;
  loading?: string;
  default?: string;
  content?: string;
  icon?: string;
}

export type PromiseT<Data = unknown> = Promise<Data> | (() => Promise<Data>);

export type PromiseTResult<Data = never> =
  | string
  | JSX.Element
  | ((data: Data) => JSX.Element | string | Promise<JSX.Element | string>);

export interface PromiseData<ToastData = never> {
  loading?: string | JSX.Element;
  success?: PromiseTResult<ToastData>;
  error?: PromiseTResult;
  description?: PromiseTResult;
  finally?: () => void | Promise<void>;
}

export interface ToastT {
  id: string;
  toasterId?: string;
  title?: JSX.Element | (() => JSX.Element);
  description?: JSX.Element | (() => JSX.Element);
  type?: ToastTypes;
  icon?: JSX.Element;
  jsx?: JSX.Element;
  /** 表面样式，默认 `popover`；单条优先于 Toaster */
  variant?: ToastVariant;
  /**
   * @deprecated 使用 `variant`。为兼容保留：`true` 等价于 `variant="semantic"`。
   */
  richColors?: boolean;
  invert?: boolean;
  closeButton?: boolean;
  dismissible?: boolean;
  duration?: number;
  delete?: boolean;
  action?: Action | JSX.Element;
  cancel?: Action | JSX.Element;
  onDismiss?: (toast: ToastT) => void;
  onAutoClose?: (toast: ToastT) => void;
  promise?: PromiseT;
  style?: JSX.CSSProperties;
  class?: string;
  classes?: ToastClassnames;
  descriptionClass?: string;
  position?: Position;
  testId?: string;
}

export type ExternalToast = Omit<
  ToastT,
  "id" | "type" | "title" | "jsx" | "delete" | "promise"
> & {
  id?: string;
  toasterId?: string;
};

export interface ToastProps {
  toast: ToastT;
  closeButton: boolean;
  duration?: number;
  class?: string;
  /** Toaster 级（toastOptions）样式，单条 toast.style 优先 */
  style?: JSX.CSSProperties;
  /** Toaster 级类名集合，单条 toast.classes 按 key 覆盖 */
  classes?: ToastClassnames;
  descriptionClass?: string;
  actionButtonStyle?: JSX.CSSProperties;
  cancelButtonStyle?: JSX.CSSProperties;
  /** 可滑动关闭的方向；空数组表示禁用滑动 */
  swipeDirections?: SwipeDirection[];
  /** 反色表面（Toaster.invert / toast.invert） */
  invert?: boolean;
  icons?: ToastIcons;
  closeButtonAriaLabel?: string;
  /** Toaster 级的表面样式（`variant` 已显式指定时忽略） */
  variant?: ToastVariant;
  defaultRichColors?: boolean;
  onRemove: (id: string) => void;
  index: number;
  total: number;
  expanded: boolean;
  position: Position;
  gap: number;
}

export const isAction = (
  action: Action | JSX.Element | undefined,
): action is Action => {
  return (action as Action)?.label !== undefined;
};
