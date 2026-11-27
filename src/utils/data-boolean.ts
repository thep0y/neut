/**
 * 把布尔状态映射到 data-* 需要的字符串，undefined 表示不输出该属性。
 *
 * Solid 2 的 data-* 属性不会像 React 那样把 boolean 序列化成 "true"/"false"，
 * 组件里到处手写三元既啰嗦又会引入不可达分支，这里收口成一个函数。
 */
export function dataBoolean(
  value: boolean | undefined,
): "true" | "false" | undefined {
  if (value === undefined) return undefined;
  return value ? "true" : "false";
}
