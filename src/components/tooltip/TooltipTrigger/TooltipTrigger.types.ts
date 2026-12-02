import type { PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type TooltipTriggerProps<T extends ValidComponent> = PolymorphicProps<T>;
