import type { BaseProps, PolymorphicProps } from "~/types";

interface BaseCollapsibleProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 关闭时仍保留内容 DOM（用 hidden 隐藏），供动画/表单持久化等场景 */
  keepMounted?: boolean;
}

export type CollapsibleProps = PolymorphicProps<
  "div",
  BaseProps & BaseCollapsibleProps,
  false
>;
