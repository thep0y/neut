#!/usr/bin/env node
/**
 * 发布包隔离类型检查：只复制 package.json + dist 到临时目录，模拟消费者
 * 从 npm 安装 @neut/ui 后的解析环境，再用真实 tsc 校验类型入口。
 *
 * 关键点：临时包目录里没有仓库根的 packages/positioner/src，因此任何
 * dist 外的相对声明引用（如 ../../packages/positioner/src）都会立即失败。
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const distDir = path.join(root, "dist");
const tscPath = path.join(root, "node_modules/typescript/bin/tsc");

if (!existsSync(path.join(distDir, "index.d.ts"))) {
  console.error("找不到 dist/index.d.ts；请先执行 bun run build。");
  process.exit(1);
}

const tempDir = mkdtempSync(path.join(tmpdir(), "neut-package-types-"));
const nodeModules = path.join(tempDir, "node_modules");

function linkPeerDependencies() {
  mkdirSync(nodeModules, { recursive: true });
  for (const entry of readdirSync(path.join(root, "node_modules"), {
    withFileTypes: true,
  })) {
    if (entry.name.startsWith(".")) continue;
    const source = path.join(root, "node_modules", entry.name);
    const target = path.join(nodeModules, entry.name);
    if (entry.name.startsWith("@")) {
      mkdirSync(target, { recursive: true });
      for (const child of readdirSync(source, { withFileTypes: true })) {
        if (child.name === "neut") continue;
        symlinkSync(
          path.join(source, child.name),
          path.join(target, child.name),
        );
      }
    } else {
      symlinkSync(source, target);
    }
  }
}

try {
  linkPeerDependencies();
  const packageDir = path.join(nodeModules, "@neut/ui");
  mkdirSync(packageDir, { recursive: true });
  // 发布包的 files 只有 dist；复制真实 package.json + dist，不带上仓库源文件。
  cpSync(
    path.join(root, "package.json"),
    path.join(packageDir, "package.json"),
  );
  cpSync(distDir, path.join(packageDir, "dist"), { recursive: true });

  writeFileSync(
    path.join(tempDir, "consumer.ts"),
    [
      'import type { Component } from "solid-js";',
      'import { Button, type ButtonProps } from "@neut/ui";',
      'import { Select, SelectContent } from "@neut/ui/components/select";',
      'import { useEscapeLayer } from "@neut/ui/hooks";',
      'import { callEventHandler } from "@neut/ui/utils";',
      "type Check = {",
      "  button: Component<ButtonProps>;",
      "  select: typeof Select;",
      "  content: typeof SelectContent;",
      "  hook: typeof useEscapeLayer;",
      "  handler: typeof callEventHandler;",
      "};",
      "export type { Check };",
      "const checkButton = Button;",
      "void checkButton;",
      "",
    ].join("\n"),
  );
  writeFileSync(
    path.join(tempDir, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          target: "ESNext",
          module: "ESNext",
          moduleResolution: "Bundler",
          strict: true,
          noEmit: true,
          skipLibCheck: false,
          jsx: "preserve",
          jsxImportSource: "@solidjs/web",
          lib: ["ESNext", "DOM", "DOM.Iterable"],
          types: [],
        },
        include: ["consumer.ts"],
      },
      null,
      2,
    ),
  );

  const result = spawnSync(process.execPath, [tscPath, "-p", tempDir], {
    cwd: tempDir,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    console.error("发布包隔离类型检查失败：");
    console.error(result.stdout);
    console.error(result.stderr);
    process.exitCode = 1;
  } else {
    console.log(
      "发布包隔离类型检查通过：仅含 package.json + dist 的 @neut/ui 可被消费者 tsc 解析。",
    );
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
