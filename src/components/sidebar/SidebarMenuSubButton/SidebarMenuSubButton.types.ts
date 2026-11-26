import type { BaseProps, PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type SidebarMenuSubButtonProps<T extends ValidComponent> =
  PolymorphicProps<
    T,
    BaseProps & {
      size?: "sm" | "md";
      isActive?: boolean;
    },
    false
  >;
