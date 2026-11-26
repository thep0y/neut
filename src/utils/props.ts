/**
 * 合并默认值与调用方 props。
 *
 * Solid 2 的 `merge` 与 1.x 的 `mergeProps` 有一个关键差异：显式的
 * `undefined` 会覆盖默认值，而 JSX 里 `prop={props.prop}` 的透传经常
 * 产生这种 key。这里用惰性 Proxy 过滤 undefined，同时避免提前读取
 * `props.children`（提前读取会让子组件在 Context Provider 之外创建）。
 */
export function mergeDefaults<T extends object>(
  defaults: T,
  ...sources: Array<object | undefined>
): any {
  const getSource = (key: PropertyKey) => {
    for (const source of sources) {
      if (source && key in source) {
        const value = (source as Record<PropertyKey, unknown>)[key];
        if (value !== undefined) return { found: true, value };
      }
    }
    return { found: false, value: undefined };
  };

  return new Proxy(defaults, {
    get(target, key, receiver) {
      const { found, value } = getSource(key);
      return found ? value : Reflect.get(target, key, receiver);
    },
    has(target, key) {
      return getSource(key).found || Reflect.has(target, key);
    },
    ownKeys(target) {
      const keys = new Set<string | symbol>();
      for (const key of Reflect.ownKeys(target)) {
        if (typeof key !== "number") keys.add(key);
      }
      for (const source of sources) {
        if (!source) continue;
        for (const key of Reflect.ownKeys(source)) {
          if (typeof key !== "number") keys.add(key);
        }
      }
      return [...keys];
    },
    getOwnPropertyDescriptor(target, key) {
      const { found, value } = getSource(key);
      if (found) {
        return {
          enumerable: true,
          configurable: true,
          writable: false,
          value,
        };
      }
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
  });
}
