import { ChevronDown } from "@lucide/solid";
import { omit } from "solid-js";
import { clsx } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { useAccordionItemContext } from "../AccordionItem/AccordionItem.context";
import type { AccordionTriggerProps } from "./AccordionTrigger.types";
import classes from "./AccordionTrigger.styles";

export const AccordionTrigger = (props: AccordionTriggerProps) => {
  const { orientation, toggle } = useAccordionContext();
  const { value, open, disabled, onOpenChange, triggerId, contentId } =
    useAccordionItemContext();

  const others = omit(props, "nativeButton", "class", "children");

  const handleClick = () => {
    if (disabled()) return;
    onOpenChange?.(!open());
    toggle(value);
  };

  return (
    <h3
      class={classes.title}
      data-orientation={orientation}
      data-open={(open() === undefined ? undefined : typeof open() === "boolean" ? (open() ? "true" : "false") : open())}
      data-disabled={disabled() ? "" : null}
      {...others}
    >
      <button
        type="button"
        id={triggerId}
        aria-controls={contentId}
        aria-expanded={(open() === undefined ? undefined : typeof open() === "boolean" ? (open() ? "true" : "false") : open())}
        aria-disabled={(disabled() === undefined ? undefined : typeof disabled() === "boolean" ? (disabled() ? "true" : "false") : disabled())}
        data-accordion-trigger=""
        class={[clsx(classes.button, props.class)]}
        onClick={handleClick}
        data-orientation={orientation}
        data-open={(open() === undefined ? undefined : typeof open() === "boolean" ? (open() ? "true" : "false") : open())}
        disabled={disabled()}
      >
        {props.children}
        <ChevronDown
          class={classes.chevron}
          data-slot="accordion-trigger-icon"
          data-open={(open() === undefined ? undefined : typeof open() === "boolean" ? (open() ? "true" : "false") : open())}
        />
      </button>
    </h3>
  );
};
