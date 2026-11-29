import type { JSX } from "@solidjs/web";

/** CheckboxIndicator 只消费 checked；其余属性由 Checkbox 统一管理。 */
export interface CheckboxIndicatorProps {
  checked: boolean;
  class?: JSX.ClassValue;
}
