import { createUniqueId, omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { AccordionItemContext } from "./AccordionItem.context";
import type { AccordionItemProps } from "./AccordionItem.types";
import s from "./AccordionItem.styles";

export const AccordionItem = (props: AccordionItemProps) => {
  const { orientation, isOpen, disabled } = useAccordionContext();

  const others = createMemo(() => ({
    ...omit(props, "value", "onOpenChange", "disabled", "class", "children"),
  }));

  const id = createUniqueId();
  const triggerId = `accordion-trigger-${id}`;
  const contentId = `accordion-content-${id}`;

  const value = () => props.value ?? id;

  const open = () => isOpen(value());
  const isDisabled = () => disabled() || !!props.disabled;

  return (
    <div
      class={[clsx(s, props.class)]}
      data-slot="accordion-item"
      data-orientation={orientation}
      data-open={open() === undefined ? undefined : open() ? "true" : "false"}
      data-disabled={isDisabled() ? "" : null}
      {...others()}
    >
      <AccordionItemContext
        value={{
          value: value(),
          triggerId,
          contentId,
          open,
          disabled: isDisabled,
          onOpenChange: props.onOpenChange,
        }}
      >
        {props.children}
      </AccordionItemContext>
    </div>
  );
};
