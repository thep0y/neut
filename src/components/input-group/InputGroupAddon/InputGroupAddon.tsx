import type { InputGroupAddonProps } from "./InputGroupAddon.types";
import { inputGroupAddonVariants } from "./InputGroupAddon.styles";
import { omit, createMemo, merge } from "solid-js";
import { callEventHandler, clsx } from "~/utils";

export const InputGroupAddon = (props: InputGroupAddonProps) => {
  const merged = merge({ align: "inline-start" } as const, props);

  const others = createMemo(() => ({
    ...omit(merged, "align", "class", "onClick"),
  }));

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: addon 是输入框的附属容器，点击只是把焦点交给内部控件；键盘路径由内部 input 提供
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={merged.align}
      class={[
        clsx(inputGroupAddonVariants({ align: merged.align }), merged.class),
      ]}
      onClick={(event) => {
        callEventHandler(merged.onClick, event);
        if (event.defaultPrevented) return;
        if ((event.target as HTMLElement).closest("button")) return;
        event.currentTarget.parentElement?.querySelector("input")?.focus();
      }}
      {...others()}
    />
  );
};
