import type { BaseProps, PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type BubbleContentProps<T extends ValidComponent = "div"> =
  PolymorphicProps<T, BaseProps>;
