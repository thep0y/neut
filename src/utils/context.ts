import { createContext, useContext } from "solid-js";

/**
 * 创建"必须存在 Provider"的 Context 与配套 hook。
 *
 * Solid 2 没有默认值的 context 更符合语义：缺失 Provider 时由 runtime 抛错；
 * 这里捕获后统一翻译成仓库约定的中文错误，调用方只需要提供组件名与 Provider 名。
 * 背景：此前 20+ 个 *.context.ts 各自复制同一段 createContext/useContext/if/throw。
 */
export function createRequiredContext<T>(provider: string) {
  const Context = createContext<T>();

  const use = (component: string): T => {
    try {
      return useContext(Context);
    } catch {
      throw new Error(`<${component}> 必须渲染在 <${provider}> 内部`);
    }
  };

  return { Context, use };
}
