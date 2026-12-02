import type { Button } from "~/components/button";
import type { PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type DropdownMenuTriggerProps<
  T extends ValidComponent = typeof Button<"button">,
> = PolymorphicProps<T>;
