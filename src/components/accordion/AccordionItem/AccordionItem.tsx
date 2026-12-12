import { createUniqueId, omit } from "solid-js";
import { cn } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { AccordionItemContext } from "./AccordionItem.context";
import type { AccordionItemProps } from "./AccordionItem.types";
import s from "./AccordionItem.styles";

export const AccordionItem = (props: AccordionItemProps) => {
  const ctx = useAccordionContext("AccordionItem");

  const others = omit(
    props,
    "value",
    "onOpenChange",
    "disabled",
    "class",
    "children",
  );

  const id = createUniqueId();
  const triggerId = `accordion-trigger-${id}`;
  const contentId = `accordion-content-${id}`;

  const value = () => props.value ?? id;

  const open = () => ctx.isOpen(value());
  const isDisabled = () => ctx.disabled() || !!props.disabled;

  return (
    <div
      class={[cn(s, props.class)]}
      data-slot="accordion-item"
      data-orientation={ctx.orientation}
      data-open={open() ? "" : undefined}
      data-closed={open() ? undefined : ""}
      data-disabled={isDisabled() ? "" : null}
      {...others}
    >
      <AccordionItemContext
        value={{
          // value / onOpenChange 都用 getter 读取，props 变化时消费者能拿到最新值
          get value() {
            return value();
          },
          triggerId,
          contentId,
          open,
          disabled: isDisabled,
          get onOpenChange() {
            return props.onOpenChange;
          },
        }}
      >
        {props.children}
      </AccordionItemContext>
    </div>
  );
};
