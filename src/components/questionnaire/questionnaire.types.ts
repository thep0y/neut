import type { ParentProps } from "solid-js";
import type { ButtonProps } from "~/components/button";
import type { BaseProps, PolymorphicProps } from "~/types";
import type { JSX, ValidComponent } from "@solidjs/web";

export type QuestionnaireItemStatus = "unanswered" | "answered" | "skipped";

/** onChange 第二参：显式取消本次作答同步（原生 change 不可取消） */
interface QuestionnaireChangeEventDetails {
  cancel: () => void;
  readonly isCanceled: boolean;
}
export type QuestionnaireShortcutMode = "letters" | "numbers";

export interface QuestionnaireChoiceDefinition {
  disabled?: boolean;
  value: string;
}

export interface QuestionnaireItemDefinition {
  choices?: readonly QuestionnaireChoiceDefinition[];
  disabled?: boolean;
  name: string;
  required?: boolean;
}

export interface QuestionnaireRootState {
  current: number;
  first: boolean;
  last: boolean;
  total: number;
}

interface BaseQuestionnaireProps extends BaseProps, ParentProps {
  /** 初始激活项 */
  defaultItem?: string;
  /** 受控激活项;不传则由内部导航 */
  item?: string;
  /** 题目定义:提供后用于按定义顺序分配快捷键、校验名/required 一致性 */
  items?: readonly QuestionnaireItemDefinition[];
  onItemChange?: (item: string) => void;
  /** 答案快捷键模式 */
  shortcuts?: QuestionnaireShortcutMode;
  /** 默认 true,关闭浏览器原生校验并走组件校验 */
  noValidate?: boolean;
  onReset?: (event: Event) => void;
  onSubmit?: (event: SubmitEvent) => void;
}

export type QuestionnaireProps = PolymorphicProps<
  "form",
  BaseQuestionnaireProps,
  false
>;

export type QuestionnaireProgressProps = PolymorphicProps<
  "div",
  BaseProps & {
    children?: JSX.Element | ((state: QuestionnaireRootState) => JSX.Element);
  },
  false
>;

export type QuestionnaireItemProps = PolymorphicProps<
  "fieldset",
  BaseProps & {
    name: string;
    required?: boolean;
    multiple?: boolean;
    disabled?: boolean;
    invalid?: boolean;
    onStatusChange?: (status: QuestionnaireItemStatus) => void;
    /** 额外挂到 fieldset 的 aria-describedby（SSR/外部提示可用） */
    describedBy?: string;
    "aria-labelledby"?: string;
  },
  false
>;

export type QuestionnaireTitleProps<T extends ValidComponent = "legend"> =
  PolymorphicProps<T, BaseProps & { id?: string; children?: JSX.Element }>;
export type QuestionnaireDescriptionProps<T extends ValidComponent = "p"> =
  PolymorphicProps<T, BaseProps & { id?: string; children?: JSX.Element }>;
export type QuestionnaireChoicesProps = PolymorphicProps<
  "div",
  BaseProps,
  false
>;

export type QuestionnaireChoiceProps = PolymorphicProps<
  "label",
  BaseProps & {
    value: string;
    checked?: boolean;
    defaultChecked?: boolean;
    disabled?: boolean;
    onChange?: (event: Event, details: QuestionnaireChangeEventDetails) => void;
  },
  false
>;

export type QuestionnaireInputType =
  | "date"
  | "datetime-local"
  | "email"
  | "month"
  | "number"
  | "password"
  | "search"
  | "tel"
  | "text"
  | "time"
  | "url"
  | "week";

export type QuestionnaireInputProps = PolymorphicProps<
  "input",
  BaseProps & {
    type?: QuestionnaireInputType;
    defaultValue?: string;
    value?: string;
    disabled?: boolean;
    onChange?: (event: Event, details: QuestionnaireChangeEventDetails) => void;
  },
  false
>;

export type QuestionnaireErrorProps<T extends ValidComponent = "p"> =
  PolymorphicProps<
    T,
    BaseProps & {
      id?: string;
      children?: JSX.Element;
      /** 必填题未作答时的提示；缺省英文，便于应用层本地化 */
      requiredMessage?: JSX.Element;
      /** 可跳过题未作答时的提示；缺省英文，便于应用层本地化 */
      optionalMessage?: JSX.Element;
    }
  >;

export type QuestionnaireNavigationProps = PolymorphicProps<
  "button",
  BaseProps & {
    variant?: ButtonProps<"button">["variant"];
    size?: ButtonProps<"button">["size"];
  },
  false
>;
