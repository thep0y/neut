import { omit } from "solid-js";
import type { LabelProps } from "./Label.types";
import { callEventHandler, cn } from "~/utils";

export const Label = (props: LabelProps) => {
  let ref: HTMLLabelElement | undefined;
  const others = omit(props, "for", "class", "onClick");

  const handleClick = (e: MouseEvent) => {
    callEventHandler(props.onClick, e);
    if (e.defaultPrevented) return;
    // 兄弟元素用 for 查找
    const htmlFor = props.for;
    if (htmlFor) {
      // 优先按 for 指向的 id 精确查找；旧实现只查 aria-labelledby，多个
      // 控件共享同一标签时会点错。找不到再回退到旧的关联方式。
      const target =
        document.getElementById(htmlFor) ??
        document.querySelector<HTMLElement>(
          `[aria-labelledby="${CSS.escape(htmlFor)}"]`,
        );
      if (!target) return;
      // 原生可标注元素交给 <label for> 的默认转发：浏览器会 focus/click 目标。
      // 这里再手动 click + preventDefault 会阻止文本框获得焦点（浏览器实测）。
      if (
        target.matches(
          "input, select, textarea, button, meter, output, progress",
        )
      ) {
        return;
      }
      // 这里点的是 `for` 指向的自定义控件（可见的那个），
      // 原生 `<label for>` 转发的是隐藏的原生控件，两者分工不同，不会重复。
      // 自定义控件一侧必须避免"再代理一次"（见 Checkbox 的可见 span），
      // 否则同一个 input 会被点两遍、状态翻转两次回到原值。
      target.focus({ preventScroll: true });
      target.click();
      // 自定义控件的可见元素会自行代理隐藏 input；这里必须阻止
      // <label for> 的原生转发，否则同一次点击会落到 input 两次。
      e.preventDefault();
      return;
    }

    // 子元素直接查询有 `aria-labelledby` 属性
    const target = ref?.querySelector<HTMLElement>("[aria-labelledby]");
    if (target && !target.contains(e.target as Node)) {
      e.preventDefault(); // 阻止 label 原生的自动点击转发
      target.click(); // 手动触发一次
    }
  };

  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: ignore
    // biome-ignore lint/a11y/useKeyWithClickEvents: label 的原生点击语义用于把点击转给关联控件，键盘由控件自身处理
    <label
      ref={(el) => {
        ref = el;
      }}
      for={props.for}
      data-slot="label"
      class={[
        cn(
          "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
          props.class,
        ),
      ]}
      onClick={handleClick}
      {...others}
    />
  );
};
