import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
  merge,
  onSettled,
  untrack,
} from "solid-js";
import type { SwitchProps } from "./Switch.types";
import {
  callEventHandler,
  cn,
  createChangeEventDetails,
  dataBoolean,
} from "~/utils";
import { classes } from "./Switch.styles";
import { useOptionalFieldContext } from "~/components/field/Field/Field.context";

export const Switch = (props: SwitchProps) => {
  const field = useOptionalFieldContext();
  const defaultID = createUniqueId();
  const generatedLabelId = createUniqueId();
  const [externalLabelId, setExternalLabelId] = createSignal<string>();
  const merged = merge({ size: "md" } as const, props);
  const id = () => (typeof props.id === "string" ? props.id : defaultID);

  const others = omit(
    merged,
    "id",
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "size",
    "disabled",
    "name",
    "value",
    "class",
    "onClick",
    "onKeyDown",
    "onChange",
    "aria-describedby",
    "aria-invalid",
  );

  // defaultChecked 只读一次作为初始种子：untrack 声明一次性快照，父组件后续
  // 改 default 不覆盖用户已经切换过的状态；不能写成 createSignal(() => ...)，
  // 否则父组件改 default 会重新派生并覆盖本地状态。
  const initialDefaultChecked = untrack(() => props.defaultChecked ?? false);
  const [internalChecked, setInternalChecked] = createSignal(
    initialDefaultChecked,
  );

  let boxRef: HTMLElement | undefined;
  let inputRef: HTMLInputElement | undefined;
  let keyboardActivation = false;

  const handleClick = (event: MouseEvent) => {
    callEventHandler(merged.onClick, event);
    if (event.defaultPrevented || merged.disabled) return;
    inputRef!.click();
  };

  /**
   * span + role="switch" 不会像原生 button 那样把 Space/Enter 合成 click，
   * 因此必须显式处理。Space 是 ARIA switch 的必需键；Enter 对齐 shadcn 的
   * button 实现。先让用户 onKeyDown 跑，用户 preventDefault 表示自行处理。
   */
  const handleKeyDown = (event: KeyboardEvent) => {
    callEventHandler(merged.onKeyDown, event);
    if (event.defaultPrevented || merged.disabled) return;
    if (event.key !== " " && event.key !== "Enter") return;

    event.preventDefault();
    if (event.repeat) return;
    keyboardActivation = true;
    try {
      (event.currentTarget as HTMLElement).click();
    } finally {
      keyboardActivation = false;
    }
  };

  const checked = createMemo(() =>
    merged.checked !== undefined ? merged.checked : internalChecked(),
  );

  const describedBy = () => {
    const ids = [props["aria-describedby"], field?.describedBy()].filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
    return ids.length > 0 ? ids.join(" ") : undefined;
  };
  const invalid = () => (field?.invalid() ? "true" : props["aria-invalid"]);

  // 与 Input/Checkbox 一样，把真实 id 注册给 Field；注销只清自己的 id。
  createEffect(
    () => id(),
    (next) => {
      // 同时登记禁用状态 accessor，Field 根据此自动输出 data-disabled。
      field?.registerControl(next, () => !!merged.disabled);
      return () => field?.unregisterControl(next);
    },
  );

  onSettled(() => {
    const label = inputRef!.labels?.[0];
    if (!label) return;
    if (!label.id) label.id = generatedLabelId;
    setExternalLabelId(label.id);
  });

  onSettled(() => {
    const input = inputRef!;
    const form = input.form;
    if (!form) return;
    const onReset = () => {
      queueMicrotask(() => {
        if (merged.checked === undefined) {
          setInternalChecked(initialDefaultChecked);
        }
        input.checked = checked();
      });
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  });

  return (
    <>
      <span
        ref={(el) => {
          boxRef = el;
        }}
        data-slot="switch"
        data-size={props.size ?? "md"}
        data-checked={checked() ? "" : undefined}
        data-unchecked={checked() ? undefined : ""}
        data-disabled={merged.disabled ? "" : undefined}
        role="switch"
        tabindex={merged.disabled ? -1 : 0}
        // 指向真正的外部 <label>；隐藏 input 没有文本，不能作为名字来源。
        aria-labelledby={
          props["aria-label"] === undefined
            ? (props["aria-labelledby"] ?? externalLabelId())
            : undefined
        }
        aria-checked={dataBoolean(checked())}
        aria-describedby={describedBy()}
        aria-invalid={invalid()}
        aria-disabled={merged.disabled ? "true" : undefined}
        class={[cn(classes.switch, merged.class)]}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        {...others}
      >
        <span
          data-slot="switch-thumb"
          class={classes.thumb}
          data-checked={checked() ? "" : undefined}
          data-unchecked={checked() ? undefined : ""}
        />
      </span>
      {/* 隐藏 input 放在可见 span 之外：role=switch 元素内再嵌可交互 input 会触发
        axe 的 nested-interactive；表单语义与 label for 转发不受影响。 */}
      <input
        ref={(el) => {
          inputRef = el;
        }}
        id={id()}
        tabindex={-1}
        aria-hidden="true"
        type="checkbox"
        checked={checked()}
        name={merged.name}
        value={merged.value}
        class="sr-only"
        disabled={merged.disabled}
        // 隐藏 input 是表单语义与 <label for> 原生转发的唯一变更入口：
        // 原生激活会直接翻转 DOM.checked，必须回写组件状态，否则可见 UI 与
        // FormData 会永久分裂（Solid 的 checked={} 绑定不会从 DOM 回读）。
        onChange={(event) => {
          if (merged.disabled) return;
          boxRef!.focus({ preventScroll: true });
          callEventHandler(merged.onChange, event);
          if (event.defaultPrevented) {
            event.currentTarget.checked = checked();
            return;
          }
          const next = event.currentTarget.checked;
          const details = createChangeEventDetails(
            keyboardActivation ? "keyboard" : "press",
            event,
            event.currentTarget,
          );
          merged.onCheckedChange?.(next, details);
          // cancel 或受控父级不采纳：原生 click 已把 DOM 翻成 next，
          // 把 DOM 复位到当前模型值，避免 UI 与表单状态脱节。
          if (!details.isCanceled && merged.checked === undefined) {
            setInternalChecked(next);
          }
          if (details.isCanceled || merged.checked !== undefined) {
            event.currentTarget.checked = checked();
          }
        }}
      />
    </>
  );
};
