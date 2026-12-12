import { omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldProps } from "./Field.types";
import { fieldVariants } from "./Field.styles";
import { FieldProvider, useOptionalFieldContext } from "./Field.context";

/**
 * Provider 内层：只有在这里才能读到 error 聚合出的 invalid，
 * 并把 data-invalid 写到根节点，供 fieldVariants 的无效态样式命中。
 */
const FieldRoot = (props: FieldProps) => {
  const field = useOptionalFieldContext();
  const orientation = () => props.orientation ?? "vertical";

  const others = omit(props, "orientation", "class", "children");

  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation()}
      data-invalid={field?.invalid() ? "true" : undefined}
      class={[cn(fieldVariants({ orientation: orientation() }), props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};

export const Field = (props: FieldProps) => (
  <FieldProvider>
    <FieldRoot {...props} />
  </FieldProvider>
);
