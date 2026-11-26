import type { Button } from "~/components/button";
import type { DialogTriggerProps } from "~/components/dialog";
import type { ValidComponent } from "@solidjs/web";

export type AlertDialogTriggerProps<
  T extends ValidComponent = typeof Button<"button">,
> = DialogTriggerProps<T>;
