import type { BaseProps, PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type SidebarGroupLabelProps<T extends ValidComponent> = PolymorphicProps<
  T,
  BaseProps
>;
