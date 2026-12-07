import type { BaseProps, PolymorphicProps } from "~/types";

export type TextareaProps = PolymorphicProps<
  "textarea",
  BaseProps & {
    /** 值回调；第二参是原生事件，受控父组件拒绝新值时可据此复位 DOM。 */
    onValueChange?: (value: string, event: Event) => void;
  },
  false
>;
