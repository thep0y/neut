import axe from "axe-core";

/**
 * jsdom 环境下的 axe 辅助。
 *
 * 只保留「结构/语义」类规则：jsdom 不做布局，色彩对比、元素可见性这类规则
 * 要么恒过、要么误报，因此显式关闭；其余 ARIA/名称/角色规则照常检查。
 */
const jsdomUnsupportedRules: Record<string, { enabled: boolean }> = {
  "color-contrast": { enabled: false },
  "color-contrast-enhanced": { enabled: false },
  "link-in-text-block": { enabled: false },
  "target-size": { enabled: false },
};

export interface AxeViolationSummary {
  id: string;
  impact: string | null;
  help: string;
  nodes: { target: string[]; html: string }[];
}

/** 对容器运行 axe，返回可读的违规摘要（空数组 = 通过） */
export async function axeViolations(
  container: Element = document.body,
): Promise<AxeViolationSummary[]> {
  // axe 用 WeakMap 缓存元素上下文，jsdom 复用 document 时需显式重置
  const result = await axe.run(container, {
    rules: jsdomUnsupportedRules,
    resultTypes: ["violations"],
  });

  return result.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact ?? null,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target.map(String),
      html: node.html,
    })),
  }));
}

/** 断言没有可访问性违规，失败时打印每条规则的节点与 HTML 片段 */
export async function expectNoAxeViolations(
  container?: Element,
): Promise<void> {
  const violations = await axeViolations(container);
  if (violations.length === 0) return;

  const details = violations
    .map(
      (violation) =>
        `[${violation.impact ?? "unknown"}] ${violation.id}: ${violation.help}\n` +
        violation.nodes
          .map((node) => `  - ${node.target.join(" ")}: ${node.html}`)
          .join("\n"),
    )
    .join("\n");

  throw new Error(`检测到 ${violations.length} 类可访问性违规：\n${details}`);
}
