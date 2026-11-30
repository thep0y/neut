import type { BaseProps, PolymorphicProps } from "~/types";

export type CarouselDotsProps = PolymorphicProps<
  "div",
  BaseProps & {
    /** 指示点容器的无障碍名称，默认 "Slide navigation"（可传本地化文案） */
    "aria-label"?: string;
    /** 单点按钮的无障碍名称，默认 "Go to slide n"（便于 i18n 覆盖） */
    dotLabel?: (index: number) => string;
  },
  false
>;
