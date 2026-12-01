import { createRequiredContext } from "~/utils/context";
import type { AccordionValue } from "../Accordion";

interface AccordionItemContextValue {
  value: AccordionValue;
  triggerId: string;
  contentId: string;
  open: () => boolean;
  disabled: () => boolean;
  onOpenChange?: (open: boolean) => void;
}

export const {
  Context: AccordionItemContext,
  use: useAccordionItemContextBase,
} = createRequiredContext<AccordionItemContextValue>("AccordionItem");

export const useAccordionItemContext = (component = "AccordionItem") =>
  useAccordionItemContextBase(component);
