import { Button } from "~/components/button/Button";
import type { InputGroupButtonProps } from "./InputGroupButton.types";
import { createMemo, omit } from "solid-js";
import { cn } from "~/utils";
import { inputGroupButtonVariants } from "./InputGroupButton.styles";

export const InputGroupButton = (props: InputGroupButtonProps) => {
  const size = () => props.size ?? "xs";
  const variant = () => props.variant ?? "ghost";
  const others = omit(props, "size", "variant", "class", "type");

  const iconOnly = createMemo(() => !!others.icon && !others.children);

  return (
    <Button
      {...others}
      type={props.type ?? "button"}
      data-size={size()}
      variant={variant()}
      class={[
        cn(
          inputGroupButtonVariants({
            size: iconOnly() ? undefined : size(),
            iconSize: iconOnly() ? size() : undefined,
          }),
          props.class,
        ),
      ]}
    />
  );
};
