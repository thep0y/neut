import { omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldProps } from "./Field.types";
import { fieldVariants } from "./Field.styles";
import { FieldProvider } from "./Field.context";

export const Field = (props: FieldProps) => {
  const orientation = () => props.orientation ?? "vertical";

  const others = omit(props, "orientation", "class", "children");

  return (
    <FieldProvider>
      <div
        role="group"
        data-slot="field"
        data-orientation={orientation()}
        class={[cn(fieldVariants({ orientation: orientation() }), props.class)]}
        {...others}
      >
        {props.children}
      </div>
    </FieldProvider>
  );
};
