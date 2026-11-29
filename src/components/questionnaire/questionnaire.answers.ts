import { createMemo, createSignal, untrack, type Accessor } from "solid-js";
import type { QuestionnaireAnswerEntry } from "./questionnaire.context";
import type { QuestionnaireItemStatus } from "./questionnaire.types";
import { isAnswerDisabled } from "./questionnaire.utils";

export interface AnswerBookkeepingOptions {
  /** 多选：选中集合可以有多项 */
  multiple: Accessor<boolean>;
  /** 必填：必填题不允许跳过 */
  required: Accessor<boolean>;
}

export interface AnswerBookkeeping {
  answers: Accessor<QuestionnaireAnswerEntry[]>;
  selections: Accessor<string[]>;
  defaults: Accessor<string[]>;
  touched: Accessor<boolean>;
  /** 每次 reset 自增，供子组件强制同步 DOM */
  resetVersion: Accessor<number>;
  status: Accessor<QuestionnaireItemStatus>;
  /** 已跳过：状态为 skipped 且不是必填 */
  skippable: Accessor<boolean>;
  answeredOk: Accessor<boolean>;
  hasInputAnswer: Accessor<boolean>;

  registerAnswerControl: (entry: QuestionnaireAnswerEntry) => () => void;
  registerAnswerSelection: (id: string, initialSelected: boolean) => () => void;
  setAnswerDefault: (id: string, selected: boolean) => void;
  setAnswerSelectionFromInteraction: (id: string, selected: boolean) => void;
  syncControlledAnswerSelection: (id: string, selected: boolean) => void;
  /**
   * 登记一个"受控选中"取值器。受控选项的选中态由调用方 props 决定（例如
   * `checked={runtime() === "local"}`），这里只登记取值器，不写入任何信号。
   *
   * `selections` 是 `internalSelections` + 这些取值器的派生 memo：受控 props
   * 变化时同一次 flush 内就得到新选中集合，不需要 effect 回写（否则会
   * 出现 EFFECT_RELAY_TEAR：先按新 runtime + 旧 selections 渲染，再补写）。
   */
  registerControlledAnswer: (
    id: string,
    checked: Accessor<boolean | undefined>,
  ) => () => void;
  /**
   * 登记答案控件的"当前是否禁用"取值器。禁用态来自调用方 props（如
   * `disabled={runtime() !== "cloud"}`），由 status memo 直接读取，
   * 不再通过 effect 回写 answers 快照（否则 runtime 变化时会出现
   * EFFECT_RELAY_TEAR：先按新 runtime + 旧 answers 渲染再补写）。
   */
  registerAnswerDisabled: (
    id: string,
    disabled: Accessor<boolean>,
  ) => () => void;
  getAnswerByElement: (target: Element) => QuestionnaireAnswerEntry | null;

  /** 标记已交互（首次校验失败后才显示错误） */
  markTouched: () => void;
  /** 跳过本题目；必填时返回 false 且不改变状态 */
  skip: () => boolean;
  /** 回到默认选择并把 touched/skipped 复位 */
  reset: () => void;
}

/**
 * 单个题目的答案账目：注册了哪些答案控件、选中的是哪些、默认值是什么、
 * 是否被跳过/触碰，以及由这些推导出的作答状态。
 *
 * 单一职责：只维护这份账目与它的读写方法，不碰 DOM 焦点、不拼 ARIA 文本、
 * 不决定校验结果——那些是 item 层的事。
 */
export function createAnswerBookkeeping(
  options: AnswerBookkeepingOptions,
): AnswerBookkeeping {
  const [answers, setAnswers] = createSignal<QuestionnaireAnswerEntry[]>([]);
  const [internalSelections, setInternalSelections] = createSignal<string[]>(
    [],
  );
  /** 受控选项的选中态取值器；只登记，不写选中集合 */
  const [controlledAnswers, setControlledAnswers] = createSignal<
    Array<{ id: string; checked: Accessor<boolean | undefined> }>
  >([]);
  const [disabledAnswers, setDisabledAnswers] = createSignal<
    Array<{ id: string; disabled: Accessor<boolean> }>
  >([]);
  const [defaults, setDefaults] = createSignal<string[]>([]);
  const [skipped, setSkipped] = createSignal(false);
  const [touched, setTouched] = createSignal(false);
  const [resetVersion, setResetVersion] = createSignal(0);

  /**
   * 是否多选是题目的静态配置（不支持运行中切换），只取一次快照。
   *
   * 这样注册/同步这些会在 effect 回调或信号 updater 里执行的方法不必在
   * 未跟踪作用域中读取响应式 props，避免 STRICT_READ_UNTRACKED。
   */
  const multiple = untrack(() => !!options.multiple());

  /** 纯函数版本：把"某 id 选中/取消"合并进现有集合 */
  const mergeSelection = (
    prev: string[],
    id: string,
    selected: boolean,
  ): string[] => {
    if (!selected) {
      return prev.includes(id) ? prev.filter((value) => value !== id) : prev;
    }
    if (!multiple) {
      return prev.length === 1 && prev[0] === id ? prev : [id];
    }
    return prev.includes(id) ? prev : [...prev, id];
  };

  const applySelection = (id: string, selected: boolean) => {
    setInternalSelections((prev) => mergeSelection(prev, id, selected));
  };

  /**
   * 对外选中集合 = 交互/默认写入的内部集合 + 受控取值器派生结果。
   *
   * 读取受控取值器让 props 变化在同一次 flush 内直接反映到 selections，
   * 子组件的 `checked/required` 等 prop 无需等 effect 回写。
   */
  const selections = createMemo(() => {
    let selected = internalSelections();
    for (const entry of controlledAnswers()) {
      const checked = entry.checked();
      if (checked === undefined) continue;
      selected = mergeSelection(selected, entry.id, checked);
    }
    return selected;
  });

  const hasInputAnswer = createMemo(() =>
    answers().some(
      (entry) =>
        entry.type === "input" &&
        !["button", "checkbox", "radio", "reset", "submit"].includes(
          entry.element.type,
        ),
    ),
  );

  /** 已登记的答案控件按 id 取"当前禁用态"；未登记者退回注册快照 + DOM */
  const isDisabledEntry = (entry: QuestionnaireAnswerEntry): boolean => {
    const registered = disabledAnswers().find((item) => item.id === entry.id);
    return registered ? registered.disabled() : isAnswerDisabled(entry);
  };

  const status = createMemo<QuestionnaireItemStatus>(() => {
    if (skipped()) return "skipped";
    const selected = selections();
    const answered = answers().some(
      (entry) => selected.includes(entry.id) && !isDisabledEntry(entry),
    );
    return answered ? "answered" : "unanswered";
  });

  return {
    answers,
    selections,
    defaults,
    touched,
    resetVersion,
    status,
    hasInputAnswer,
    skippable: createMemo(() => status() === "skipped" && !options.required()),
    answeredOk: createMemo(() => status() === "answered"),

    registerAnswerControl(entry) {
      setAnswers((prev) => {
        const existing = prev.find(
          (item) => item.id === entry.id || item.element === entry.element,
        );
        if (
          existing &&
          existing.id === entry.id &&
          existing.type === entry.type &&
          existing.value === entry.value &&
          existing.disabled === entry.disabled &&
          existing.ownDisabled === entry.ownDisabled
        ) {
          return prev;
        }
        return [
          ...prev.filter(
            (item) => item.id !== entry.id && item.element !== entry.element,
          ),
          entry,
        ];
      });
      return () => setAnswers((prev) => prev.filter((item) => item !== entry));
    },

    registerAnswerSelection(id, initialSelected) {
      if (initialSelected) {
        setInternalSelections((prev) => {
          if (!multiple) return prev.length ? prev : [id];
          return prev.includes(id) ? prev : [...prev, id];
        });
      }
      return () => {
        setInternalSelections((prev) => prev.filter((value) => value !== id));
        setDefaults((prev) => prev.filter((value) => value !== id));
      };
    },

    setAnswerDefault(id, selected) {
      setDefaults((prev) => {
        if (!selected) {
          return prev.includes(id)
            ? prev.filter((value) => value !== id)
            : prev;
        }
        return prev.includes(id) ? prev : [...prev, id];
      });
    },

    setAnswerSelectionFromInteraction(id, selected) {
      // 用户重新作答即视为取消"跳过"
      setSkipped(false);
      applySelection(id, selected);
    },

    syncControlledAnswerSelection(id, selected) {
      applySelection(id, selected);
    },

    registerControlledAnswer(id, checked) {
      setControlledAnswers((prev) => [...prev, { id, checked }]);
      return () =>
        setControlledAnswers((prev) =>
          prev.filter((entry) => entry.id !== id || entry.checked !== checked),
        );
    },

    registerAnswerDisabled(id, disabled) {
      setDisabledAnswers((prev) => [...prev, { id, disabled }]);
      return () =>
        setDisabledAnswers((prev) =>
          prev.filter(
            (entry) => entry.id !== id || entry.disabled !== disabled,
          ),
        );
    },

    getAnswerByElement(target) {
      return answers().find((entry) => entry.element === target) ?? null;
    },

    markTouched() {
      setTouched(true);
    },

    skip() {
      if (options.required()) return false;
      setInternalSelections([]);
      setSkipped(true);
      return true;
    },

    reset() {
      setTouched(false);
      setSkipped(false);
      setInternalSelections(
        multiple ? [...defaults()] : defaults().slice(0, 1),
      );
      setResetVersion((value) => value + 1);
    },
  };
}
