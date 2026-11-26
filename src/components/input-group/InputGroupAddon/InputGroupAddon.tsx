import type { InputGroupAddonProps } from "./InputGroupAddon.types";
import { inputGroupAddonVariants } from "./InputGroupAddon.styles";
import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";

export const InputGroupAddon = (props: InputGroupAddonProps) => {
  const merged = mergeDefaults({ align: "inline-start" } as const, props);

  const others = createMemo(() => ({ ...omit(merged, "align", "class") }));

  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={merged.align}
      class={[
        clsx(inputGroupAddonVariants({ align: merged.align }), merged.class),
      ]}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) {
          return;
        }
        e.currentTarget.parentElement?.querySelector("input")?.focus();
      }}
      {...others()}
    />
  );
};
