import type { PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type PopoverTriggerProps<T extends ValidComponent> = PolymorphicProps<T>;
