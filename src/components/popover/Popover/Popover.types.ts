import type { Accessor, ParentProps, Setter } from "solid-js";
import type { ChangeEventDetails } from "~/utils";

export type PopoverChangeEventReason =
  "trigger-press" | "outside-press" | "escape-key" | "none";

export type PopoverChangeEventDetails =
  ChangeEventDetails<PopoverChangeEventReason>;

export interface PopoverProps extends ParentProps {
  /** 受控打开状态；不传则内部自管理（非受控模式） */
  open?: boolean;
  /** 非受控模式下的初始打开状态 */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: PopoverChangeEventDetails) => void;
  disabled?: boolean;
  /** 是否启用 modal 模式：开启后内容可聚焦、Tab 循环并移入焦点 */
  modal?: boolean;
  /**
   * 打开时是否锁定页面滚动，默认 true：锁住文档滚动并拦截浮层之外的
   * 滚轮/触摸滚动，避免浮层锚点随页面滚动而"飘移"；浮层内容自身仍可滚动。
   */
  lockScroll?: boolean;
}

export interface PopoverContextValue {
  open: Accessor<boolean>;
  disabled: Accessor<boolean>;
  modal: Accessor<boolean>;
  /**
   * 内容最终 id：默认自动生成，被 PopoverContent 传入的自定义 id 覆盖。
   * 保持 `string` 以兼容既有外部消费方；Popover 侧用 getter 在读取时
   * 追踪 override 信号，因此 JSX/effect 中读到的始终是最新值。
   */
  contentId: string;
  /** 供 PopoverContent 登记自定义 id；传 undefined 恢复自动生成 id。 */
  setContentIdOverride: Setter<string | undefined>;
  titleId: Accessor<string | undefined>;
  setTitleId: Setter<string | undefined>;
  descriptionId: Accessor<string | undefined>;
  setDescriptionId: Setter<string | undefined>;
  reference: Accessor<Element | undefined>;
  setReference: (el: Element | undefined) => void;
  floating: Accessor<HTMLElement | undefined>;
  setFloating: (el: HTMLElement | undefined) => void;
  openPopover: (reason?: PopoverChangeEventReason, event?: Event) => void;
  closePopover: (reason?: PopoverChangeEventReason, event?: Event) => void;
  togglePopover: (reason?: PopoverChangeEventReason, event?: Event) => void;
}
