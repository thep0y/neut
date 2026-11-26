import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import { AccordionProvider } from "./Accordion.context";
import type { AccordionProps } from "./Accordion.types";
import { useAccordion } from "./useAccordion";
import s from "./Accordion.styles";

export const Accordion = (props: AccordionProps) => {
  const merged = mergeDefaults(
    {
      hiddenUntilFound: false,
      loopFocus: true,
      multiple: false,
      disabled: false,
      orientation: "vertical",
      keepMounted: false,
      dir: "ltr",
    } as const,
    props,
  );

  const others = createMemo(() => ({
    ...omit(
      merged,
      "defaultValue",
      "value",
      "onValueChange",
      "hiddenUntilFound",
      "loopFocus",
      "multiple",
      "disabled",
      "orientation",
      "class",
      "keepMounted",
      "dir",
      "children",
    ),
  }));

  const { handleKeyDown } = useAccordion({
    loopFocus: () => merged.loopFocus,
  });

  return (
    <section
      class={[clsx(s, merged.class)]}
      data-orientation={merged.orientation}
      data-slot="accordion"
      dir={merged.dir}
      onKeyDown={handleKeyDown}
      {...others()}
    >
      <AccordionProvider
        orientation={merged.orientation}
        disabled={merged.disabled}
        keepMounted={merged.keepMounted}
        hiddenUntilFound={merged.hiddenUntilFound}
        defaultValue={props.defaultValue}
        value={props.value}
        multiple={props.multiple}
        onValueChange={props.onValueChange}
      >
        {/* children 是1个以上 AccordionItem */}
        {merged.children}
      </AccordionProvider>
    </section>
  );
};
