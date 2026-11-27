import { ChevronDown } from "@lucide/solid";
import { omit, createMemo } from "solid-js";
import { clsx, dataBoolean } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { useAccordionItemContext } from "../AccordionItem/AccordionItem.context";
import type { AccordionTriggerProps } from "./AccordionTrigger.types";
import classes from "./AccordionTrigger.styles";

export const AccordionTrigger = (props: AccordionTriggerProps) => {
  const { orientation, toggle } = useAccordionContext();
  const { value, open, disabled, onOpenChange, triggerId, contentId } =
    useAccordionItemContext();

  const others = createMemo(() => ({
    ...omit(props, "nativeButton", "class", "children"),
  }));

  const handleClick = () => {
    if (disabled()) return;
    onOpenChange?.(!open());
    toggle(value);
  };

  return (
    <h3
      class={classes.title}
      data-orientation={orientation}
      data-open={dataBoolean(open())}
      data-disabled={disabled() ? "" : null}
      {...others()}
    >
      <button
        type="button"
        id={triggerId}
        aria-controls={contentId}
        aria-expanded={dataBoolean(open())}
        aria-disabled={dataBoolean(disabled())}
        data-accordion-trigger=""
        class={[clsx(classes.button, props.class)]}
        onClick={handleClick}
        data-orientation={orientation}
        data-open={dataBoolean(open())}
        disabled={disabled()}
      >
        {props.children}
        <ChevronDown
          class={classes.chevron}
          data-slot="accordion-trigger-icon"
          data-open={dataBoolean(open())}
        />
      </button>
    </h3>
  );
};
