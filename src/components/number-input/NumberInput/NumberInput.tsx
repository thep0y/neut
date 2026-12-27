import { Minus, Plus } from "@lucide/solid";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/input-group";
import { cn, createRefEffect } from "~/utils";
import { useNumberInputHandlers } from "./useNumberInputHandlers";
import { useNumberInputModel } from "./useNumberInputModel";
import type { NumberInputProps } from "./NumberInput.types";
import type { JSX } from "@solidjs/web";

/**
 * NumberInput:数字输入框,带自定义的减/加按钮,避开原生 `type="number"`
 * 在各浏览器里样式与行为都不一致的 spinner。
 *
 * 复用 `InputGroup` 系列(InputGroupAddon/InputGroupButton/InputGroupInput),
 * 输入框用 `type="text"` + `inputmode="decimal"` + `role="spinbutton"`。
 *
 * 这是便捷封装;可组合的 parts(Increment/Decrement/ScrubArea 等)与更多能力
 * 见同目录的 DESIGN.md「后续待实现」。
 *
 * @example
 * ```tsx
 * const [qty, setQty] = createSignal<number | null>(1);
 * <NumberInput value={qty()} onValueChange={(v) => setQty(v)} min={1} max={99} />
 * ```
 */
function formValue(value: number | null): string {
  if (value === null) return "";
  return String(value);
}

export function NumberInput(props: NumberInputProps): JSX.Element {
  const model = useNumberInputModel(() => props);
  const { handleInput, handleBlur, handleKeyDown } = useNumberInputHandlers(
    model,
    () => props,
  );

  return (
    <InputGroup class={cn("w-32", props.class)}>
      <InputGroupAddon align="inline-start">
        <InputGroupButton
          icon={<Minus />}
          aria-label={props.decrementLabel ?? "Decrease"}
          disabled={!model.canDecrement()}
          onClick={(event) =>
            model.stepBy(-model.step(), "button-press", event)
          }
        />
      </InputGroupAddon>
      <InputGroupInput
        ref={createRefEffect((el) => {
          const form = el.form;
          if (!form) return () => {};
          const onReset = () => {
            // 等浏览器完成原生 reset 后再同步模型与可见文本，避免被 reset 默认行为覆盖。
            queueMicrotask(() => {
              model.reset();
              el.value = model.text();
            });
          };
          form.addEventListener("reset", onReset);
          return () => form.removeEventListener("reset", onReset);
        })}
        id={props.id}
        role="spinbutton"
        inputmode="decimal"
        autocomplete="off"
        value={model.text()}
        onInput={(next: string, event) => handleInput(next, event)}
        onFocus={() => model.setFocused(true)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        disabled={props.disabled}
        readonly={props.readOnly}
        required={props.required}
        placeholder={props.placeholder}
        aria-label={props["aria-label"]}
        aria-valuenow={model.value() ?? undefined}
        aria-valuemin={props.min}
        aria-valuemax={props.max}
      />
      {/* 可见 input 是格式化文本；表单提交用隐藏字段，避免把 "2 kg" 当数字。 */}
      {props.name ? (
        <input
          type="hidden"
          name={props.name}
          value={formValue(model.value())}
          disabled={props.disabled}
        />
      ) : null}
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          icon={<Plus />}
          aria-label={props.incrementLabel ?? "Increase"}
          disabled={!model.canIncrement()}
          onClick={(event) => model.stepBy(model.step(), "button-press", event)}
        />
      </InputGroupAddon>
    </InputGroup>
  );
}
