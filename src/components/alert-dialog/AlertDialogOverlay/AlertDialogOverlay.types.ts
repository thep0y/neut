import type { BaseProps, PolymorphicProps } from "~/types";

export type AlertDialogOverlayProps = PolymorphicProps<
  "div",
  BaseProps & {
    /** 点击遮罩是否关闭，AlertDialog 默认 false（必须显式选择） */
    dismissOnOverlayClick?: boolean;
  },
  false
>;
