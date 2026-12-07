import { createSignal, createStore } from "solid-js";

/**
 * 选项 id 与禁用登记。
 *
 * id 不能用 String(value) 派生：对象会变成 [object Object]，含空格的值会产生
 * 非法 id。这里按注册顺序生成无空白 id，并用引用计数在选项卸载后回收。
 *
 * 禁用项按 optionId 存到 store 的布尔叶子：每个 item 只订阅自己的 key，
 * 不再每次注册都复制整个 Set 并让所有 item 重跑。
 */
export function useComboboxOptions(listId: string) {
  const optionIds = new Map<unknown, string>();
  const optionRefs = new Map<unknown, number>();
  let optionSeq = 0;

  const optionId = (value: unknown) => {
    const existing = optionIds.get(value);
    if (existing) return existing;
    const id = `${listId}-option-${optionSeq++}`;
    optionIds.set(value, id);
    return id;
  };

  const retainOptionId = (value: unknown) => {
    optionRefs.set(value, (optionRefs.get(value) ?? 0) + 1);
    return optionId(value);
  };

  const releaseOptionId = (value: unknown) => {
    const count = (optionRefs.get(value) ?? 1) - 1;
    if (count > 0) {
      optionRefs.set(value, count);
      return;
    }
    optionRefs.delete(value);
    optionIds.delete(value);
  };

  const [disabledMap, setDisabledMap] = createStore<Record<string, boolean>>(
    {},
  );
  const [disabledVersion, setDisabledVersion] = createSignal(0);
  const isItemDisabled = (item: unknown) => !!disabledMap[optionId(item)];

  const registerItemDisabled = (item: unknown) => {
    const id = optionId(item);
    setDisabledMap((draft) => {
      draft[id] = true;
    });
    setDisabledVersion((version) => version + 1);
    return () => {
      setDisabledMap((draft) => {
        delete draft[id];
      });
      setDisabledVersion((version) => version + 1);
    };
  };

  return {
    optionId,
    retainOptionId,
    releaseOptionId,
    disabledVersion,
    isItemDisabled,
    registerItemDisabled,
  };
}
