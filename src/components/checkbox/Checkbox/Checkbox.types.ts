import type { ChangeEventDetails } from "~/utils";
import type { BaseProps, PolymorphicProps } from "~/types";

export type CheckboxChangeReason = "input-change";
export type CheckboxChangeEventDetails =
  ChangeEventDetails<CheckboxChangeReason>;

interface BaseCheckboxProps {
  defaultChecked?: boolean;
  checked?: boolean;
  /** 半选状态；只影响 aria/data 与原生 input.indeterminate，不改变 checked */
  indeterminate?: boolean;
  /** 选中状态变化；第二参对齐 Base UI 的 ChangeEventDetails */
  onCheckedChange?: (
    checked: boolean,
    details: CheckboxChangeEventDetails,
  ) => void;
  name?: string;
  disabled?: boolean;
}

export type CheckboxProps = Omit<
  PolymorphicProps<"span", BaseProps & BaseCheckboxProps, false>,
  "children" | "onClick"
>;
