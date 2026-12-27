import type { NumberInputProps } from "./NumberInput.types";
import type { NumberInputModel } from "./useNumberInputModel";

export interface NumberInputHandlers {
  handleInput: (raw: string, event?: Event) => void;
  handleBlur: (event?: FocusEvent) => void;
  handleKeyDown: (event: KeyboardEvent) => void;
}

/** 输入、失焦与键盘交互；状态与提交语义由 useNumberInputModel 提供。 */
export function useNumberInputHandlers(
  model: NumberInputModel,
  props: () => NumberInputProps,
): NumberInputHandlers {
  const handleInput = (raw: string, event?: Event) => {
    model.setDraft(raw);
    const parsed = model.parse(raw);
    // 输入过程中不立即 clamp,否则无法敲入越界中间值;失焦/回车再收敛
    if (parsed !== null) model.commit(parsed, "input", event);
  };

  const handleBlur = (event?: FocusEvent) => {
    const raw = model.text();
    const valueBeforeCommit = model.value();
    const edited = model.draft() !== undefined;
    model.setFocused(false);
    model.setDraft(undefined);
    // 没编辑过（例如自定义 format 显示 5%，只是聚焦后失焦）或只读时不能重新解析显示文本。
    if (props().readOnly || !edited) {
      model.setRejected(null);
      return;
    }
    const parsed = model.parse(raw);
    if (parsed === null) {
      if (valueBeforeCommit !== null) model.commit(null, "blur", event);
      // 受控模式下 value 不会被这次提交改写；记录拒绝时的值，让空白保留到
      // 下一次外部 value 变化为止（旧的 queueMicrotask 标记会让 effect 再回写）。
      model.setRejected({ value: model.value() });
      return;
    }
    model.setRejected(null);
    model.commitClamped(parsed, "blur", event);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (props().disabled || props().readOnly) return;
    switch (event.key) {
      case "ArrowUp":
        event.preventDefault();
        model.stepBy(model.step(), "keyboard", event);
        break;
      case "ArrowDown":
        event.preventDefault();
        model.stepBy(-model.step(), "keyboard", event);
        break;
      case "PageUp":
        event.preventDefault();
        model.stepBy(model.largeStep(), "keyboard", event);
        break;
      case "PageDown":
        event.preventDefault();
        model.stepBy(-model.largeStep(), "keyboard", event);
        break;
      case "Home":
        if (props().min !== undefined) {
          event.preventDefault();
          model.commitClamped(props().min!, "keyboard", event);
        }
        break;
      case "End":
        if (props().max !== undefined) {
          event.preventDefault();
          model.commitClamped(props().max!, "keyboard", event);
        }
        break;
      case "Enter": {
        event.preventDefault();
        const parsed = model.parse(model.text());
        if (parsed !== null) model.commitClamped(parsed, "keyboard", event);
        break;
      }
      case "Escape":
        event.preventDefault();
        model.setRejected(null);
        model.setDraft(undefined);
        break;
      default:
        break;
    }
  };

  return { handleInput, handleBlur, handleKeyDown };
}
