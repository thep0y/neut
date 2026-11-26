import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import type { FieldProps } from "./Field.types";
import { fieldVariants } from "./Field.styles";

export const Field = (props: FieldProps) => {
  const merged = mergeDefaults({ orientation: "vertical" } as const, props);

  const others = createMemo(() => ({
    ...omit(merged, "orientation", "class"),
  }));

  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={merged.orientation}
      class={[
        clsx(fieldVariants({ orientation: merged.orientation }), merged.class),
      ]}
      {...others()}
    />
  );
};
