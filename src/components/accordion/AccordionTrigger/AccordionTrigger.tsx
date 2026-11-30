import { ChevronDown } from "@lucide/solid";
import { omit, createMemo } from "solid-js";
import { callEventHandler, clsx, dataBoolean } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { useAccordionItemContext } from "../AccordionItem/AccordionItem.context";
import type { AccordionTriggerProps } from "./AccordionTrigger.types";
import classes from "./AccordionTrigger.styles";

export const AccordionTrigger = (props: AccordionTriggerProps) => {
  const ctx = useAccordionContext();
  const item = useAccordionItemContext();
  const { open, disabled, onOpenChange, triggerId, contentId } = item;

  const others = createMemo(() => ({
    ...omit(props, "nativeButton", "class", "children", "onClick"),
  }));

  const handleClick = (event: MouseEvent) => {
    callEventHandler(props.onClick, event);
    if (event.defaultPrevented || disabled()) return;
    onOpenChange?.(!open());
    ctx.toggle(item.value);
  };

  return (
    <h3
      class={classes.title}
      data-orientation={ctx.orientation}
      data-open={dataBoolean(open())}
      data-disabled={disabled() ? "" : null}
      {...others()}
    >
      <button
        type="button"
        id={triggerId}
        data-slot="accordion-trigger"
        aria-controls={contentId}
        aria-expanded={dataBoolean(open())}
        aria-disabled={dataBoolean(disabled())}
        data-accordion-trigger=""
        class={[clsx(classes.button, props.class)]}
        onClick={handleClick}
        data-orientation={ctx.orientation}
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
