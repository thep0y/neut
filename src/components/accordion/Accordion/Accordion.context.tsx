import { createStore, type ParentProps, untrack } from "solid-js";
import { createRequiredContext } from "~/utils/context";
import type { AccordionValue } from "./Accordion.types";

interface AccordionContextValue {
  orientation: "horizontal" | "vertical";
  disabled: () => boolean;
  keepMounted: () => boolean;
  hiddenUntilFound: () => boolean;
  isOpen: (value: string | number) => boolean;
  toggle: (value: string | number) => void;
}

/** 非受控展开表按「类型 + 字符串」编码，避免 number 1 与 string "1" 互相命中。 */
const valueKey = (value: AccordionValue) => `${typeof value}:${String(value)}`;

const { Context: AccordionContext, use: useAccordionContextBase } =
  createRequiredContext<AccordionContextValue>("Accordion");

export function AccordionProvider(
  props: ParentProps & {
    orientation: "horizontal" | "vertical";
    disabled?: boolean;
    keepMounted?: boolean;
    hiddenUntilFound?: boolean;
    defaultValue?: AccordionValue[];
    value?: AccordionValue[];
    multiple?: boolean;
    onValueChange?: (value: (string | number)[]) => void;
  },
) {
  // defaultValue 只是初始值：untrack 表示这是一次性快照，
  // 之后 props.defaultValue 变化不应重置用户已经切换过的展开项。
  const [openMap, setOpenMap] = createStore<
    Record<string, AccordionValue | undefined>
  >(
    untrack(() =>
      (props.defaultValue ?? []).reduce(
        (acc, val) => {
          acc[valueKey(val)] = val;
          return acc;
        },
        {} as Record<string, AccordionValue | undefined>,
      ),
    ),
  );

  const isOpen = (value: AccordionValue) => {
    if (props.value) {
      // 受控模式：依赖外部传入的数据
      return props.value.includes(value);
    }
    // 非受控模式：O(1) 的细粒度追踪，只订阅该 value 对应的 key
    return openMap[valueKey(value)] !== undefined;
  };

  const toggle = (value: string | number) => {
    // 【受控模式】只通知外部，不改本地状态
    if (props.value) {
      const current = props.value;
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : props.multiple
          ? [...current, value]
          : [value];
      props.onValueChange?.(next);
      return;
    }

    // 非受控模式：细粒度更新，只改动涉及的 key
    const key = valueKey(value);

    const isCurrentlyOpen = openMap[key] !== undefined;
    const current = Object.values(openMap).filter(
      (v): v is AccordionValue => v !== undefined,
    );
    const next = isCurrentlyOpen
      ? current.filter((v) => v !== value)
      : props.multiple
        ? [...current, value]
        : [value];

    if (!props.multiple) {
      setOpenMap((draft) => {
        for (const k in draft) {
          draft[k] = undefined;
        }
        if (!isCurrentlyOpen) {
          draft[key] = value;
        }
      });
    } else {
      setOpenMap((draft) => {
        draft[key] = isCurrentlyOpen ? undefined : value;
      });
    }

    // 通知外部
    props.onValueChange?.(next);
  };

  const contextValue: AccordionContextValue = {
    // 使用 getter 确保 props.orientation 改变时能响应
    get orientation() {
      return props.orientation;
    },
    disabled: () => !!props.disabled,
    keepMounted: () => !!props.keepMounted,
    hiddenUntilFound: () => !!props.hiddenUntilFound,
    isOpen,
    toggle,
  };

  return (
    <AccordionContext value={contextValue}>{props.children}</AccordionContext>
  );
}

export const useAccordionContext = (component = "Accordion") =>
  useAccordionContextBase(component);
