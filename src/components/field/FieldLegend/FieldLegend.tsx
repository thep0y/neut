import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import type { FieldLegendProps } from "./FieldLegend.types";

export const FieldLegend = (props: FieldLegendProps) => {
  const merged = mergeDefaults({ variant: "legend" } as const, props);

  const others = createMemo(() => ({ ...omit(merged, "variant", "class") }));

  return (
    <legend
      data-slot="field-legend"
      data-variant={merged.variant}
      class={[
        clsx(
          "mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base",
          merged.class,
        ),
      ]}
      {...others()}
    />
  );
};
