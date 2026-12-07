import type { InputGroupAddonProps } from "./InputGroupAddon.types";
import { inputGroupAddonVariants } from "./InputGroupAddon.styles";
import { omit } from "solid-js";
import { callEventHandler, cn } from "~/utils";

export const InputGroupAddon = (props: InputGroupAddonProps) => {
  const align = () => props.align ?? "inline-start";

  const others = omit(props, "align", "class", "onClick", "children");

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: addon 是输入框的附属容器，点击只是把焦点交给内部控件；键盘路径由内部 input 提供
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align()}
      class={[cn(inputGroupAddonVariants({ align: align() }), props.class)]}
      onClick={(event) => {
        callEventHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        if ((event.target as HTMLElement).closest("button")) return;
        event.currentTarget.parentElement
          ?.querySelector<HTMLElement>('[data-slot="input-group-control"]')
          ?.focus();
      }}
      {...others}
    >
      {props.children}
    </div>
  );
};
