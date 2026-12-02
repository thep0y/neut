import type { BaseProps, PolymorphicProps } from "~/types";
import type { JSX } from "@solidjs/web";

export type SidebarProviderProps = PolymorphicProps<
  "div",
  BaseProps & {
    defaultOpen?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    style?: JSX.CSSProperties;
  },
  false
>;
