import { Button } from "~/components/button/Button";
import type { InputGroupButtonProps } from "./InputGroupButton.types";
import { createMemo, omit } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import { inputGroupButtonVariants } from "./InputGroupButton.styles";

export const InputGroupButton = (props: InputGroupButtonProps) => {
  const merged = mergeDefaults(
    { type: "button", variant: "ghost", size: "xs" } as const,
    props,
  );
  const others = omit(merged, "size", "variant", "class");

  const iconOnly = createMemo(() => !!others.icon && !others.children);

  return (
    <Button
      {...others}
      data-size={merged.size}
      variant={merged.variant}
      class={[
        clsx(
          inputGroupButtonVariants({
            size: iconOnly() ? undefined : merged.size,
            iconSize: iconOnly() ? merged.size : undefined,
          }),
          merged.class,
        ),
      ]}
    />
  );
};
