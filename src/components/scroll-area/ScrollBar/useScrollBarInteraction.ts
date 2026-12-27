/**
 * ScrollBar 的交互逻辑：拖动滑块、点击 track、键盘滚动。
 *
 * 单一职责：绑定/解绑 DOM 事件并把「用户意图」翻译成滚动位置写入，
 * 计算部分委托给 `ScrollBar.utils.ts`；不关心样式、ARIA 与可见性。
 */

import { type Accessor, onSettled } from "solid-js";
import {
  applyScrollPos,
  isVertical,
  keyboardScrollDelta,
  maxScrollOf,
  type Orientation,
  scrollFromKeyboard,
  scrollFromTrackClick,
  scrollPosOf,
} from "./ScrollBar.utils";
import { createThumbDrag } from "./scroll-bar.thumb-drag";

interface Options {
  /** track 元素访问器（拖动比例、点击换算都要读它的尺寸） */
  track: () => HTMLDivElement | undefined;
  /** 被滚动容器的访问器 */
  viewport: () => HTMLDivElement | undefined;
  /** 当前滚动轴 */
  orientation: Accessor<Orientation>;
  /** 拖动开始/结束的回调（组件用它维护 dragging 状态） */
  onDragChange: (dragging: boolean) => void;
}

interface ScrollBarInteraction {
  onThumbPointerDown: (event: PointerEvent) => void;
  onTrackPointerDown: (event: PointerEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

const isOrthogonalArrow = (key: string, vertical: boolean) =>
  vertical
    ? key === "ArrowLeft" || key === "ArrowRight"
    : key === "ArrowUp" || key === "ArrowDown";

const resolveKeyboardDelta = (
  event: KeyboardEvent,
  pageSize: number,
  rtl: boolean,
) => {
  const delta = keyboardScrollDelta(event.key, pageSize);
  if (delta === undefined) return undefined;
  if (!rtl) return delta;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") return -delta;
  return delta;
};

export function useScrollBarInteraction({
  track,
  viewport,
  orientation,
  onDragChange,
}: Options): ScrollBarInteraction {
  // 拖动滑块的会话逻辑在 scroll-bar.thumb-drag：本 hook 只管接线与卸载兜底
  const thumbDrag = createThumbDrag({
    track,
    viewport,
    orientation,
    onDragChange,
  });

  // 组件级 teardown：用 onSettled 返回值注册，拖拽会话随组件销毁一起解绑
  onSettled(() => () => thumbDrag.dispose());

  const onThumbPointerDown = (event: PointerEvent) => thumbDrag.start(event);

  /**
   * 点击 track：按点击比例平滑滚到对应位置。
   *
   * 点击滑块时不会走到这里——滑块自己的 pointerdown handler 会 `stopPropagation()`，
   * 因此无需再判断 `event.target`（原实现里那条判断在真实 DOM 与 jsdom 中均不可达，
   * 已用变异测试确认删除后所有用例仍通过）。
   */
  const onTrackPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const vp = viewport();
    const el = track();
    if (!vp || !el) return;

    const axis = orientation();
    const rtl = !isVertical(axis) && getComputedStyle(vp).direction === "rtl";
    const target = scrollFromTrackClick(
      axis,
      el.getBoundingClientRect(),
      event,
      maxScrollOf(axis, vp),
    );
    vp.scrollTo({
      [isVertical(axis) ? "top" : "left"]: rtl ? -target : target,
      behavior: "smooth",
    });
  };

  /** 键盘滚动：方向键小步、Page 键翻页、Home/End 到两端 */
  const onKeyDown = (event: KeyboardEvent) => {
    const vp = viewport();
    if (!vp) return;

    const axis = orientation();
    const vertical = isVertical(axis);
    if (isOrthogonalArrow(event.key, vertical)) return;
    const pageSize = vertical ? vp.clientHeight : vp.clientWidth;
    const rtl = !vertical && getComputedStyle(vp).direction === "rtl";
    const delta = resolveKeyboardDelta(event, pageSize, rtl);
    if (delta === undefined) return;

    event.preventDefault();
    const scrollSize = vertical ? vp.scrollHeight : vp.scrollWidth;
    const max = maxScrollOf(axis, vp);
    applyScrollPos(
      axis,
      vp,
      scrollFromKeyboard(scrollPosOf(axis, vp, rtl), delta, max, scrollSize),
      rtl,
    );
  };

  return { onThumbPointerDown, onTrackPointerDown, onKeyDown };
}
