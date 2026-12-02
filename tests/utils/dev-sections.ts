import type { Section } from "../../dev/examples/shared";

/** dev playground 示例模块（eager 导入，供冒烟测试共享） */
export const devSectionModules = import.meta.glob("../../dev/examples/*.tsx", {
  eager: true,
}) as Record<string, Record<string, unknown>>;

export function collectSections(mod: Record<string, unknown>): Section[] {
  for (const value of Object.values(mod)) {
    if (
      Array.isArray(value) &&
      value.length > 0 &&
      typeof (value[0] as Section)?.component === "function"
    ) {
      return value as Section[];
    }
  }
  return [];
}
