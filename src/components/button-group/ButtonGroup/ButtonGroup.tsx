import { omit } from "solid-js";
import { cn } from "~/utils";
import { buttonGroupVariants } from "./ButtonGroup.styles";
import type { ButtonGroupProps } from "./ButtonGroup.types";

export const ButtonGroup = (props: ButtonGroupProps) => {
  const others = omit(props, "orientation", "class");
  const orientation = () => props.orientation ?? "horizontal";
  return (
    <fieldset
      data-slot="button-group"
      data-orientation={orientation()}
      class={[
        cn(buttonGroupVariants({ orientation: orientation() }), props.class),
      ]}
      {...others}
    />
  );
};
