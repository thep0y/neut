import { ChevronDown } from "@lucide/solid";
import { omit } from "solid-js";
import { dynamic, type JSX } from "@solidjs/web";
import { callEventHandler, cn, dataBoolean, forwardRef } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { useAccordionItemContext } from "../AccordionItem/AccordionItem.context";
import type { AccordionTriggerProps } from "./AccordionTrigger.types";
import classes from "./AccordionTrigger.styles";

export const AccordionTrigger = (props: AccordionTriggerProps) => {
  const ctx = useAccordionContext("AccordionTrigger");
  const item = useAccordionItemContext("AccordionTrigger");
  const { open, disabled, onOpenChange, triggerId, contentId } = item;

  // 交互/ARIA/样式属性落在 button 上；h3 只保留标题语义与测试标记。
  const others = omit(
    props,
    "nativeButton",
    "class",
    "children",
    "onClick",
    "onKeyDown",
    "id",
    "ref",
    "data-testid",
    "data-slot",
    "aria-controls",
    "aria-expanded",
    "aria-disabled",
  );

  const isNative = () => props.nativeButton !== false;
  const Component = dynamic(() => (isNative() ? "button" : "span"));

  const toggle = () => {
    if (disabled()) return;
    onOpenChange?.(!open());
    ctx.toggle(item.value);
  };

  const handleClick = (event: MouseEvent) => {
    callEventHandler(props.onClick, event);
    if (event.defaultPrevented) return;
    toggle();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    callEventHandler(props.onKeyDown, event);
    if (event.defaultPrevented || isNative()) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggle();
  };

  return (
    <h3
      class={classes.title}
      data-testid={props["data-testid"]}
      data-orientation={ctx.orientation}
      data-open={open() ? "" : undefined}
      data-closed={open() ? undefined : ""}
      data-disabled={disabled() ? "" : null}
    >
      <Component
        // 交互属性（id/aria/style/data-*/onFocus 等）都在可聚焦元素上，
        // 不再落到 h3；用户 id 仍让位给内部 triggerId，保证 content 的
        // aria-labelledby 始终有效。
        {...(others as unknown as JSX.ButtonHTMLAttributes<HTMLButtonElement>)}
        ref={forwardRef<HTMLElement>(() => props.ref as never)}
        type={isNative() ? "button" : undefined}
        role={isNative() ? undefined : "button"}
        tabindex={isNative() ? undefined : disabled() ? -1 : 0}
        id={triggerId}
        data-slot="accordion-trigger"
        aria-controls={contentId}
        aria-expanded={dataBoolean(open())}
        aria-disabled={dataBoolean(disabled())}
        data-accordion-trigger=""
        class={[cn(classes.button, props.class)]}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        data-orientation={ctx.orientation}
        data-open={open() ? "" : undefined}
        data-closed={open() ? undefined : ""}
        disabled={isNative() ? disabled() : undefined}
      >
        {props.children}
        <ChevronDown
          class={classes.chevron}
          data-slot="accordion-trigger-icon"
          data-open={open() ? "" : undefined}
          data-closed={open() ? undefined : ""}
        />
      </Component>
    </h3>
  );
};
