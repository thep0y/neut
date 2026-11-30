import type { BaseProps, PolymorphicProps } from "~/types";

export type CollapsibleContentProps = PolymorphicProps<
  "div",
  BaseProps & {
    /** 覆盖根上的 keepMounted：关闭时保留 DOM 并写 hidden */
    keepMounted?: boolean;
  },
  false
>;
