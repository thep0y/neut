import type { BaseProps, PolymorphicProps } from "~/types";

export type SidebarMenuSkeletonProps = PolymorphicProps<
  "div",
  BaseProps & {
    showIcon?: boolean;
    /** 文字骨架宽度，默认 70%；固定值避免 SSR/水合随机宽度不一致 */
    width?: string;
  },
  false
>;
