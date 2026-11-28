import { createMemo, type Accessor } from "solid-js";
import type { QuestionnaireItemHandle } from "./questionnaire.context";
import type { QuestionnaireItemDefinition } from "./questionnaire.types";
import { compareDocumentOrder } from "./questionnaire.utils";

export interface ItemViewOptions {
  /** 已注册的题目句柄（注册顺序） */
  registered: Accessor<QuestionnaireItemHandle[]>;
  /** DOM 结构版本号：子节点换位后据此重排 */
  domVersion: Accessor<number>;
  /** 受控的激活项名字（undefined 表示非受控） */
  controlledItem: Accessor<string | undefined>;
  /** 非受控模式下内部记录的激活项名字 */
  internalName: Accessor<string | null>;
  /** 初始激活项；未设置时按首个注册/首个可用项回退 */
  defaultItem?: Accessor<string | undefined>;
  /** 声明式题目定义（用于快捷键与校验元数据） */
  definitions: Accessor<readonly QuestionnaireItemDefinition[] | undefined>;
}

export interface ItemView {
  /** 按 DOM 顺序排列的全部题目 */
  ordered: Accessor<QuestionnaireItemHandle[]>;
  /** 可参与导航的题目（排除 disabled） */
  enabled: Accessor<QuestionnaireItemHandle[]>;
  /** 当前激活题目的名字 */
  activeName: Accessor<string | null>;
  /** 当前激活题目（不在可用列表时为 null） */
  activeItem: Accessor<QuestionnaireItemHandle | null>;
  /** 可用题目数、激活项下标（-1 表示不在列表里） */
  total: Accessor<number>;
  index: Accessor<number>;
  /** 面向用户的进度：从 1 开始，没有激活项时为 0 */
  current: Accessor<number>;
  first: Accessor<boolean>;
  last: Accessor<boolean>;
  /** 题目定义按名字建索引；未提供定义时为 null */
  itemDefinitions: Accessor<Map<string, QuestionnaireItemDefinition> | null>;
}

/**
 * 题目视图：把"注册表 + DOM 版本 + 当前项"推导成导航需要的派生状态。
 *
 * 单一职责：只做派生计算（排序、过滤、定位、进度、定义索引），
 * 不改变任何状态——所以它可以在不触发导航的前提下被单独断言。
 */
export function createItemView(options: ItemViewOptions): ItemView {
  /**
   * 排序键：DOM 顺序优先；两者都还没连进文档（注册早于插入）时返回 0，
   * 由 sort 的稳定性保持注册顺序——注册顺序就是渲染顺序，因此初始挂载也是对的。
   * 节点连上文档后 domVersion 会变化，这里再按真实 DOM 顺序收敛。
   */
  const ordered = createMemo(() => {
    options.domVersion();
    const registered = options.registered();
    return [...registered].sort((a, b) => {
      const byDom = compareDocumentOrder(a.element, b.element);
      if (byDom !== 0) return byDom;
      return registered.indexOf(a) - registered.indexOf(b);
    });
  });

  const enabled = createMemo(() =>
    ordered().filter((item) => !item.disabled()),
  );

  /**
   * 当前激活项名字：受控值优先；否则用内部名，内部名无效时按
   * "defaultItem → 首个注册项（注册顺序）→ 首个可用项（DOM 顺序）"回退。
   *
   * 回退在这里完成派生，而不是由 root 的 effect 把结果写回信号：
   * 否则注册表变化时下游 memo 会先看到"新注册表 + 旧名字"，effect 再补写名字，
   * 触发 Solid 2 的 EFFECT_RELAY_TEAR。
   */
  const activeName = createMemo((): string | null => {
    const controlled = options.controlledItem();
    if (controlled !== undefined) return controlled;
    const name = options.internalName();
    const list = enabled();
    if (name !== null && list.some((entry) => entry.name === name)) {
      return name;
    }
    const defaultItem = options.defaultItem?.();
    if (name === null && defaultItem === undefined) {
      const firstRegistered = options
        .registered()
        .find((entry) => !entry.disabled())?.name;
      if (firstRegistered !== undefined) return firstRegistered;
    }
    return resolveActiveName({
      enabled: list,
      controlledItem: undefined,
      defaultItem,
    });
  });

  const activeItem = createMemo(
    () => enabled().find((item) => item.name === activeName()) ?? null,
  );

  const total = createMemo(() => enabled().length);

  const index = createMemo(() =>
    enabled().findIndex((item) => item.name === activeName()),
  );

  const current = createMemo(() => (index() < 0 ? 0 : index() + 1));

  const itemDefinitions = createMemo(() => {
    const list = options.definitions();
    if (!list) return null;
    return new Map(list.map((definition) => [definition.name, definition]));
  });

  return {
    ordered,
    enabled,
    activeName,
    activeItem,
    total,
    index,
    current,
    first: createMemo(() => total() > 0 && index() === 0),
    last: createMemo(() => total() > 0 && index() === total() - 1),
    itemDefinitions,
  };
}

/**
 * 该激活哪个题目：优先受控值与 `defaultItem`，两者都不在可用列表里时退到第一个。
 * 纯函数——列表与候选值都由调用方给出。
 */
export function resolveActiveName(options: {
  enabled: readonly QuestionnaireItemHandle[];
  controlledItem: string | undefined;
  defaultItem: string | undefined;
}): string | null {
  const { enabled, controlledItem, defaultItem } = options;
  const candidate = controlledItem ?? defaultItem;
  if (candidate && enabled.some((entry) => entry.name === candidate)) {
    return candidate;
  }
  return enabled[0]?.name ?? null;
}
