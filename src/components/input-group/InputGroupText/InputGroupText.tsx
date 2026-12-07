import { omit } from "solid-js";
import type { InputGroupTextProps } from "./InputGroupText.types";
import { cn } from "~/utils";

export const InputGroupText = (props: InputGroupTextProps) => {
  const others = omit(props, "class", "children");

  return (
    <span
      class={[
        cn(
          "flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </span>
  );
};
