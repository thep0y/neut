import type { PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type DialogTriggerProps<T extends ValidComponent> = PolymorphicProps<T>;
