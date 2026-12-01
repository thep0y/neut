/**
 * Toast 退场动画时长（ms）。
 *
 * 必须与 Toast 的 CSS 动画保持一致：useToastLifecycle 的移除兜底与内联
 * animation-duration 共用这个值，避免改样式后组件提前移除或长时间残留。
 */
export const TOAST_EXIT_ANIMATION_MS = 200;
