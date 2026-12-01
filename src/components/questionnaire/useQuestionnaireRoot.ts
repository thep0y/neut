import {
  createEffect,
  createMemo,
  createSignal,
  onFlush,
  type Accessor,
} from "solid-js";
import type { QuestionnaireRootContextValue } from "./questionnaire.context";
import type {
  QuestionnaireItemDefinition,
  QuestionnaireShortcutMode,
} from "./questionnaire.types";
import { createDomVersionWatcher } from "./questionnaire.dom-watch";
import { createItemView, resolveActiveName } from "./questionnaire.item-view";
import { handleQuestionnaireKeyDown } from "./questionnaire.keys";
import { createItemRegistry } from "./questionnaire.registry";

interface Options {
  item: Accessor<string | undefined>;
  defaultItem: Accessor<string | undefined>;
  items: Accessor<readonly QuestionnaireItemDefinition[] | undefined>;
  shortcuts: Accessor<QuestionnaireShortcutMode | undefined>;
  noValidate: Accessor<boolean | undefined>;
  onItemChange: (item: string) => void;
  onReset?: (event: Event) => void;
  onSubmit?: (event: SubmitEvent) => void;
  formRef: Accessor<HTMLFormElement | undefined>;
}

/**
 * Questionnaire 根状态机:
 * - 注册各 Item(按 DOM 顺序排序),维护激活项与进度;
 * - 导航(上一题/下一题/跳过/提交)与校验;
 * - 键盘:Mod+Enter 提交、上下箭头在答案间移动、左右箭头切题、方向键/Esc/快捷键。
 */
export function useQuestionnaireRoot(options: Options): {
  context: QuestionnaireRootContextValue;
  formProps: {
    /** shortcuts 属性保持响应式：由 memo 产出，供 form JSX 内读取 */
    "data-shortcuts": Accessor<string | undefined>;
    onKeyDown: (event: KeyboardEvent) => void;
    onSubmit: (event: SubmitEvent) => void;
    onReset: (event: Event) => void;
  };
} {
  const registry = createItemRegistry();
  const domVersion = createDomVersionWatcher(options.formRef);
  const [internalName, setInternalName] = createSignal<string | null>(null);
  let pendingFocus: { name: string; target: "item" | "invalid" } | null = null;

  const view = createItemView({
    registered: registry.items,
    domVersion,
    controlledItem: options.item,
    internalName,
    defaultItem: options.defaultItem,
    definitions: options.items,
  });
  const { enabled, activeName, activeItem, total, index, first, last } = view;
  const { current, itemDefinitions } = view;

  const resolveName = () =>
    resolveActiveName({
      enabled: enabled(),
      controlledItem: options.item(),
      defaultItem: options.defaultItem(),
    });

  const registerItem = registry.register;

  const navigate = (
    name: string | null,
    target: "item" | "invalid" = "item",
  ) => {
    if (!name) return;
    if (name === activeName()) {
      if (target === "invalid") activeItem()?.focusInvalid();
      return;
    }
    pendingFocus = { name, target };
    if (options.item() === undefined) setInternalName(name);
    options.onItemChange?.(name);
  };

  const requestSubmit = () => options.formRef()?.requestSubmit();

  const goNext = () => {
    const item = activeItem();
    if (!item) return;
    if (!item.validate()) {
      item.focusInvalid();
      return;
    }
    const list = enabled();
    const position = list.indexOf(item);
    if (position < 0 || position >= list.length - 1) return;
    navigate(list[position + 1]!.name);
  };

  const goPrevious = () => {
    const list = enabled();
    const position = index();
    if (position <= 0) return;
    navigate(list[position - 1]!.name);
  };

  const skipCurrent = () => {
    const item = activeItem();
    if (!item || item.required()) return;
    item.skip();
    if (last()) {
      onFlush(requestSubmit);
      return;
    }
    const list = enabled();
    const position = list.indexOf(item);
    // 走到这里说明 last() 为 false，即 position 必然小于末位；
    // 且 position 与 item-view 的 index() 同源于 enabled()，因此下一项一定存在
    navigate(list[position + 1].name);
  };

  const submitOrNext = () => {
    if (last()) requestSubmit();
    else goNext();
  };

  const handleSubmit = (event: SubmitEvent) => {
    const invalid = enabled().find((item) => !item.validate());
    if (invalid) {
      event.preventDefault();
      navigate(invalid.name, "invalid");
      return;
    }
    options.onSubmit?.(event);
  };

  const handleReset = (event: Event) => {
    options.onReset?.(event);
    if (event.defaultPrevented) return;
    for (const item of enabled()) item.reset();
    navigate(resolveName());
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const item = activeItem();
    if (!item) return;

    handleQuestionnaireKeyDown(event, {
      item,
      status: () => item.status(),
      shortcuts: options.shortcuts() ?? null,
      goNext,
      goPrevious,
      submitOrNext,
    });
  };

  let focusToken = 0;

  // 导航后聚焦新激活项(或它的首个答案控件)。微任务没有取消 API，用 token
  // 让快速连续导航时只有最后一次聚焦生效，避免焦点被旧目标抢走。
  createEffect(
    () => ({ name: activeName(), list: enabled() }),
    (state) => {
      if (!pendingFocus || pendingFocus.name !== state.name) return;
      const target = pendingFocus.target;
      pendingFocus = null;
      const handle = state.list.find((item) => item.name === state.name);
      if (!handle) return;
      // 聚焦保留微任务：effect apply 时 target 选项/输入可能还没挂载，
      // 提前 focus 会落到错误元素并产生未登记诊断；这里需要一次"子项已挂载"的
      // 延后，等后续引入明确的挂载回调后再收敛。
      const token = ++focusToken;
      queueMicrotask(() => {
        if (token !== focusToken) return;
        if (target === "invalid") handle.focusInvalid();
        else handle.focus();
      });
    },
  );

  const context: QuestionnaireRootContextValue = {
    state: () => ({
      current: current(),
      first: first(),
      last: last(),
      total: total(),
    }),
    activeItemName: activeName,
    activeItemRequired: () => activeItem()?.required() ?? null,
    activeItemStatus: () => activeItem()?.status() ?? null,
    shortcuts: () => options.shortcuts() ?? null,
    nativeValidation: () => options.noValidate() === false,
    itemDefinitions,
    registerItem,
    goNext,
    goPrevious,
    skipCurrent,
    requestSubmit,
  };

  return {
    context,
    formProps: {
      "data-shortcuts": createMemo(() => options.shortcuts()),
      onKeyDown: handleKeyDown,
      onSubmit: handleSubmit,
      onReset: handleReset,
    },
  };
}
