import {
  createMemo,
  createSignal,
  useContext,
  type Accessor,
  type ParentProps,
} from "solid-js";
import { createRequiredContext } from "~/utils/context";

export interface FieldContextValue {
  /** 当前控件 id；Input/Checkbox/Switch 等挂载后会用实际 id 覆盖。 */
  controlId: Accessor<string | undefined>;
  labelId: Accessor<string | undefined>;
  descriptionId: Accessor<string | undefined>;
  errorId: Accessor<string | undefined>;
  /** 供控件写入 aria-describedby 的组合 id。 */
  describedBy: Accessor<string | undefined>;
  invalid: Accessor<boolean>;
  registerControl: (id: string) => void;
  /** 只清理自己写入的 id，避免多个控件交替挂载时误清后挂载者。 */
  unregisterControl: (id: string) => void;
  registerLabel: (id: string | undefined) => void;
  registerDescription: (id: string | undefined) => void;
  registerError: (id: string | undefined) => void;
}

const { Context: FieldContext } =
  createRequiredContext<FieldContextValue>("Field");

export function FieldProvider(props: ParentProps) {
  // 用一个栈保存已挂载控件，最后注册者生效；先卸载的控件不会清掉仍在的控件。
  const [controlIds, setControlIds] = createSignal<string[]>([]);
  const controlId = createMemo(() => controlIds().at(-1));
  const [labelId, setLabelId] = createSignal<string>();
  const [descriptionId, setDescriptionId] = createSignal<string>();
  const [errorId, setErrorId] = createSignal<string>();

  const describedBy = createMemo(() => {
    const ids = [descriptionId(), errorId()].filter((id): id is string =>
      Boolean(id),
    );
    return ids.length > 0 ? ids.join(" ") : undefined;
  });
  const invalid = createMemo(() => errorId() !== undefined);

  const value: FieldContextValue = {
    controlId,
    labelId,
    descriptionId,
    errorId,
    describedBy,
    invalid,
    registerControl: (id) =>
      setControlIds((current) => [
        ...current.filter((item) => item !== id),
        id,
      ]),
    unregisterControl: (id) =>
      setControlIds((current) => current.filter((item) => item !== id)),
    registerLabel: setLabelId,
    registerDescription: setDescriptionId,
    registerError: setErrorId,
  };

  return <FieldContext value={value}>{props.children}</FieldContext>;
}

/** Input/Label 等可选协作者使用；不在 Field 内时返回 undefined。 */
export function useOptionalFieldContext(): FieldContextValue | undefined {
  try {
    return useContext(FieldContext);
  } catch {
    return undefined;
  }
}
