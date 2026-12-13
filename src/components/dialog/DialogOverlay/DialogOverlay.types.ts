import type { BaseProps, PolymorphicProps } from "~/types";

export type DialogOverlayProps = PolymorphicProps<
  "div",
  BaseProps & {
    /** 点击 Overlay 是否关闭，默认 true */
    dismissOnOverlayClick?: boolean;
    /** @internal DialogSurface 内建遮罩标记；手动组合时不要传 */
    internal?: boolean;
  },
  false
>;
