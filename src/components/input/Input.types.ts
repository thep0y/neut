import type { JSX } from "@solidjs/web";

type InputType =
  | "button"
  | "checkbox"
  | "color"
  | "date"
  | "datetime-local"
  | "email"
  | "file"
  | "hidden"
  | "image"
  | "month"
  | "number"
  | "password"
  | "radio"
  | "range"
  | "reset"
  | "search"
  | "submit"
  | "tel"
  | "text"
  | "time"
  | "url"
  | "week";

type NativeInputProps = JSX.IntrinsicElements["input"];

interface NumberInputSpecifics {
  type: "number";
  onChange?: (value: number, event: Event) => void;
  onInput?: (value: number, event: Event) => void;
  defaultValue?: number;
}

interface TextInputSpecifics {
  type?: Exclude<InputType, "number">;
  onChange?: (value: string, event: Event) => void;
  onInput?: (value: string, event: Event) => void;
  defaultValue?: string;
}

export type InputProps =
  | (NumberInputSpecifics & Omit<NativeInputProps, keyof NumberInputSpecifics>)
  | (TextInputSpecifics & Omit<NativeInputProps, keyof TextInputSpecifics>);
