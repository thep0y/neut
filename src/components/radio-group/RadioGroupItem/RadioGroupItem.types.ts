import type { JSX } from "@solidjs/web";
import type { BaseProps } from "~/types";

/** 显式列出原生 button 属性，避免 [key: string]: any 让拼错的 aria/属性静默通过。 */
export type RadioGroupItemProps = BaseProps &
  Omit<
    JSX.ButtonHTMLAttributes<HTMLButtonElement>,
    "value" | "disabled" | "id" | "type" | "role"
  > & {
    /** 当前 radio 的值，必须与 RadioGroup 的 value 进行比较 */
    value: string;
    disabled?: boolean;
    id?: string;
  };
