import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";
import type { SelectOptionValue } from "../Select/Select.types";

export type SelectItemProps<T extends SelectOptionValue = SelectOptionValue> =
  Omit<HTMLAttributes<"div">, "children"> & {
    children?: JSX.Element;
    value: T;
    /** 不传的话，会尝试用 children 是字符串时的内容当 label，否则用 value 本身 */
    label?: string;
    disabled?: boolean;
  };
