import { omit, createMemo, merge } from "solid-js";
import { callEventHandler, clsx } from "~/utils";
import { AccordionProvider } from "./Accordion.context";
import type { AccordionProps } from "./Accordion.types";
import { useAccordion } from "./useAccordion";
import s from "./Accordion.styles";

export const Accordion = (props: AccordionProps) => {
  const merged = merge(
    {
      hiddenUntilFound: false,
      loopFocus: true,
      multiple: false,
      disabled: false,
      orientation: "vertical",
      keepMounted: false,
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
      "onKeyDown",
    ),
  }));

  const { handleKeyDown } = useAccordion({
    loopFocus: () => merged.loopFocus,
    orientation: () => merged.orientation,
  });

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 键盘由容器在 trigger 之间 roving，section 自身不是交互控件
    <section
      class={[clsx(s, merged.class)]}
      data-orientation={merged.orientation}
      data-slot="accordion"
      dir={merged.dir}
      onKeyDown={(event) => {
        callEventHandler(merged.onKeyDown, event);
        if (!event.defaultPrevented) handleKeyDown(event);
      }}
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
