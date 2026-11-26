import type { PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type SelectTriggerProps<T extends ValidComponent> = PolymorphicProps<T>;
