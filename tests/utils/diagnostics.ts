import { afterEach, beforeEach, expect } from "vitest";

/**
 * Solid 2 dev 诊断守卫。
 *
 * 组件库的功能断言很容易在"诊断其实已经报警"的情况下照样通过（本仓库就踩过
 * 多次：EFFECT_RELAY_TEAR / UNSTABLE_LIST_IDENTITY / IMMUTABLE_UPDATE_IN_STORE
 * 都是在功能测试全绿时由浏览器手工发现的）。这里把每个用例内 console.warn /
 * console.error 里的 `[CODE]` 诊断收集起来，用例结束后默认要求为空。
 *
 * 允许两类豁免：
 * 1. 全局默认豁免：`REACTIVITY_HALTED`（专门的错误边界用例会主动让它抛错）。
 * 2. 按测试文件的 allowlist：见 tests/diagnostics.allowlist.ts。只允许
 *    "测试替身/夹具自身缺陷"这类无法修组件库来解决的条目，并写明原因。
 */
const DEFAULT_ALLOWED = ["REACTIVITY_HALTED"];

const allowlist = await import("../diagnostics.allowlist").then(
  (mod) => mod.diagnosticsAllowlist,
);

let captured: string[] = [];
let allowedCodes = new Set(DEFAULT_ALLOWED);
const original = {
  warn: console.warn,
  error: console.error,
};

function capture(source: "warn" | "error", args: unknown[]) {
  captured.push(args.map(String).join(" "));
  original[source](...args);
}

function relativeTestPath(): string {
  const testPath = (expect.getState().testPath ?? "").replace(/\\/g, "/");
  const cwd = (globalThis as { process?: { cwd?: () => string } }).process
    ?.cwd?.()
    ?.replace(/\\/g, "/");
  if (!cwd) return testPath;
  return testPath.startsWith(cwd) ? testPath.slice(cwd.length + 1) : testPath;
}

function codesOf(messages: string[]): string[] {
  const codes = new Set<string>();
  for (const message of messages) {
    const match = message.match(/^\[([A-Z][A-Z0-9_]*)\]/m);
    if (match) codes.add(match[1]!);
  }
  return [...codes];
}

function install() {
  beforeEach(() => {
    captured = [];
    const file = relativeTestPath();
    allowedCodes = new Set(DEFAULT_ALLOWED);
    for (const entry of allowlist.get(file) ?? []) allowedCodes.add(entry.code);
    console.warn = (...args: unknown[]) => capture("warn", args);
    console.error = (...args: unknown[]) => capture("error", args);
  });

  afterEach(() => {
    console.warn = original.warn;
    console.error = original.error;
    const codes = codesOf(captured);
    const unexpected = codes.filter((code) => !allowedCodes.has(code));
    if (unexpected.length === 0) return;
    const details = captured.filter((message) =>
      /^\[[A-Z][A-Z0-9_]*\]/m.test(message),
    );
    throw new Error(
      "用例产生了未登记的 Solid 诊断: " +
        unexpected.join(", ") +
        "\n--- " +
        relativeTestPath() +
        " ---\n" +
        details.join("\n---\n") +
        "\n\n如属测试替身自身缺陷，请在 tests/diagnostics.allowlist.ts 登记原因。",
    );
  });
}

install();
