import type { Button } from "~/components/button";
import type { BaseButtonProps } from "~/components/button/Button.types";
import type { PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type TimePickerTriggerProps<
  T extends ValidComponent = typeof Button<"button">,
> = PolymorphicProps<T, BaseButtonProps>;
