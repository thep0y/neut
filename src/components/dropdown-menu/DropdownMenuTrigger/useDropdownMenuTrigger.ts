import { useDropdownMenuContext } from "../DropdownMenu/DropdownMenu.context";

export function useDropdownMenuTrigger(
  /**
   * 触发器自身的 disabled（根状态之外的 `props.disabled`）。
   * 必须参与守卫：多态渲染成 div/a 时浏览器不会帮忙屏蔽点击，
   * 只判 `ctx.disabled()` 会让"禁用的触发器"照样打开菜单。
   */
  ownDisabled: () => boolean,
) {
  const ctx = useDropdownMenuContext("DropdownMenuTrigger");
  const disabled = () => ctx.disabled() || ownDisabled();

  const handleClick = (event: Event) => {
    if (disabled()) return;
    ctx.toggle(event);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (disabled()) return;
    if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
    event.preventDefault();
    if (ctx.open()) return;
    if (event.key === "ArrowUp") ctx.openWithHighlight("last", event);
    else ctx.openWithHighlight("first", event);
  };

  return { ctx, handleClick, handleKeyDown };
}
