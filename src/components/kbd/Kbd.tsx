import { omit, createMemo } from "solid-js";
import type { KbdGroupProps, KbdProps } from "./Kbd.types";
import { clsx } from "~/utils";

export const Kbd = (props: KbdProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <kbd
      data-slot="kbd"
      class={[
        clsx(
          "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&_svg:not([class*='size-'])]:size-3",
          props.class,
        ),
      ]}
      {...others()}
    />
  );
};

export const KbdGroup = (props: KbdGroupProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <kbd
      data-slot="kbd-group"
      class={[clsx("inline-flex items-center gap-1", props.class)]}
      {...others()}
    />
  );
};
