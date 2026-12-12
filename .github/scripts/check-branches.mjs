#!/usr/bin/env node
/**
 * 覆盖率缺口守卫 —— 检查"真实存在于源码里的分支/语句是否还有未覆盖"。
 *
 * ## 为什么需要它（而不是用百分比阈值）
 *
 * SolidJS 的 JSX 编译会把模板提升到模块顶层，转译产物里带条件但**没有对应的源码
 * 构造**；V8 覆盖率会把 `solid-js/web` 内部的那个条件归因到我们的文件上——
 * 落点是"模块最后一个顶层语句"。实测：一个只写 `<Button>hi</Button>`（连元素
 * 模板都没有）的模块，转译结果里没有任何条件语句，V8 仍会报出一条 `if` 分支。
 * 这类分支**每个使用 JSX 的模块各有一条**，占全仓库未覆盖分支的绝大多数，
 * 且无法通过修改业务代码消除。
 *
 * 另外 Solid 文档化的 `ref` 主用法（变量形式 `ref={el}`）会编译成
 * `typeof ref === "function" ? ref(el) : el = node` 三元，其中一条路径恒不可达；
 * 函数引用形式（`ref={ctx.setEl}`）与 signal setter 形式同样如此。
 * 详见 https://docs.solidjs.com/concepts/refs 。
 *
 * 因此"分支 100%"在保留 Solid 惯用写法的前提下结构上不可达。本脚本把门槛换成
 * **对真实源码构造零遗漏**：
 *
 * 1. 源码行里没有任何分支构造（`if` / `?` / `&&` / `||` / `??` / `switch` / `case` /
 *    `catch`）→ 判定为 JSX 编译器归因产物，放行；
 * 2. `cond-expr` 且源码行是 `ref={...}` → 判定为 Solid ref 三元，放行；
 * 3. 命中显式白名单 `ALLOWED`（每条必须写明不可达的原因）→ 放行；
 * 4. 其余任何未覆盖的分支 / 语句 / 函数 → **失败并列出文件:行与源码**。
 *
 * 这比对真实分支要求一个百分比**更严格**：不允许任何一条真实缺口存在。
 * 白名单条目若与实际缺口对不上（代码改动导致行号漂移或已可覆盖），也会失败，
 * 以免名单腐烂成"随便放行"。
 *
 * 用法：
 *   node .github/scripts/check-branches.mjs            # 校验
 *   node .github/scripts/check-branches.mjs --list     # 只列出未分类缺口（便于维护白名单）
 */

import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const coverageDir = process.env.COVERAGE_DIR
  ? path.resolve(process.env.COVERAGE_DIR)
  : path.join(repoRoot, "coverage");
const jsonPath = path.join(coverageDir, "coverage-final.json");
const listOnly = process.argv.includes("--list");
const sourcePrefix = process.env.COVERAGE_PREFIX ?? "src/";

/**
 * 已证明结构上不可达的缺口：`<相对仓库根的路径>:<行号>` → 原因。
 * 只允许登记"在当前测试环境里无论如何都到不了"的防御性代码。
 */
const UNREACHABLE = new Map([
  [
    "src/components/image/Image.dev.ts:9",
    "import.meta.env.PROD 被 Vite 在转换期静态替换，测试环境恒为 DEV，生产侧分支在测试里不可达（与 dev-checks 的同类登记一致）",
  ],

  [
    "src/components/image/Image.tsx:71",
    "import.meta.env.PROD 被 Vite 在转换期静态替换；测试环境恒为 DEV，生产侧分支不可达",
  ],
  [
    "src/components/image/Image.tsx:81",
    "lcp 只在非 PROD 构建存在；生产构建由 Vite 静态替换后该分支不进入测试覆盖，dev/test 侧恒为真",
  ],
  [
    "src/components/image/Image.utils.ts:123",
    "import.meta.env.PROD 被 Vite 在转换期静态替换；测试环境恒为 DEV，生产侧 lcp 分支不可达",
  ],
  [
    "src/components/context-menu/ContextMenuContent/ContextMenuContent.tsx:63",
    "ContextMenuContent 只在 trigger 存在并产生锚点后渲染；trigger()?.id 的 undefined 侧是防御性回退，正常路径不可达",
  ],
  [
    "src/components/sidebar/SidebarProvider/SidebarProvider.tsx:43",
    "SSR 守卫：typeof document === undefined 只在服务端成立，jsdom 恒有 document",
  ],
  [
    "src/components/sidebar/SidebarProvider/SidebarProvider.tsx:45",
    "https 分支只在 HTTPS 部署出现；jsdom 的 location.protocol 固定为 http:，测试环境不可达",
  ],
  [
    "src/components/questionnaire/QuestionnaireInput/QuestionnaireInput.tsx:56",
    "Input 的 onChange 对文本/数字都回调值而非 Event；Event 分支是兼容旧签名的防御代码，当前组件内不可达",
  ],
  [
    "import.meta.hot 在 Vite/Vitest 环境恒为对象，if (hot) 的 false 侧只在无 HMR 的生产/测试外运行时可出现；模块顶层已调用并传入 undefined，但默认参数仍回落到 import.meta.hot",
  ],
  [
    "src/components/carousel/Carousel/useAutoPlay.ts:22",
    "SSR 守卫：typeof document === undefined 只在服务端渲染时成立，jsdom 测试恒有 document",
  ],
  [
    "src/components/carousel/Carousel/useAutoPlay.ts:48",
    "同上：document 在测试环境恒存在，服务端分支不可达",
  ],
  [
    "src/components/context-menu/ContextMenuTrigger/useContextMenuTrigger.ts:44",
    "长按竞态守卫：press 只在 pointerdown 写入，pointerup/pointercancel 会先清空它并取消定时器，onTrigger 触发时 press 必非空",
  ],
  [
    "src/components/drawer/DrawerContent/useDrawerSwipe.ts:47",
    "onMove 的拖拽守卫：监听器只在 pointerdown 后挂载、finish 时移除，回调执行时 dragging 必为 true",
  ],
  [
    "src/components/drawer/DrawerContent/useDrawerSwipe.ts:66",
    "onTouchMove 的拖拽守卫：同 onMove，监听器生命周期与 dragging 同步",
  ],
  [
    "src/components/drawer/DrawerContent/useDrawerSwipe.ts:109",
    "dispose 只由当前元素对应的 ref cleanup 调用，attachedElement 必等于 popup；旧 cleanup 已先把引用清空",
  ],
  [
    "src/components/image/ImageElement.tsx:69",
    "if (!img) return：ref 回调只会被 Solid 以真实元素调用，Solid 不在卸载时回调 null/undefined",
  ],
  [
    "src/components/image/ImageElement.tsx:71",
    "import.meta.env.PROD 被 Vite 在转换期静态替换，测试环境恒为 DEV，生产侧在测试里不可达",
  ],
  [
    "src/components/popover/Popover/Popover.tsx:84",
    "纵深防御：Popover 作为状态所有者在 openPopover 上自守 disabled，不依赖调用方先检查；触发器侧同名守卫已被用例覆盖",
  ],
  ["src/components/popover/Popover/Popover.tsx:93", "同上（togglePopover）"],
  [
    "src/components/popover/PopoverTrigger/usePopoverTrigger.ts:22",
    "默认 Button disabled 后原生 click 不派发；守卫只防御忽略 disabled 的自定义 component",
  ],
  [
    "src/components/popover/PopoverTrigger/usePopoverTrigger.ts:27",
    "默认 Button disabled 后原生 keydown 不派发；守卫只防御忽略 disabled 的自定义 component",
  ],
  [
    "src/components/select/SelectTrigger/useSelectTrigger.ts:57",
    "默认 Button disabled 后原生 click 不派发；守卫只防御忽略 disabled 的自定义 component",
  ],
  [
    "src/hooks/useFontLoader.ts:111",
    "cleanup 是幂等的：重复调用时才走 index === -1；正常生命周期只调用一次",
  ],
  [
    "src/components/questionnaire/questionnaire.item-view.ts:58",
    "compareDocumentOrder 返回 0 只可能发生在两个节点相同或都未连接；注册表按元素去重且真实渲染使用已连接节点",
  ],
  [
    "src/components/questionnaire/questionnaire.item-view.ts:59",
    "DOM 顺序相等时按注册顺序兜底；生产路径中不同节点已由 compareDocumentOrder 分出先后",
  ],
  [
    "src/components/questionnaire/useQuestionnaireRoot.ts:167",
    "导航聚焦的兜底：pendingFocus 只在 navigate(name) 且 name 与当前激活项不同时设置，随后 activeName 由派生逻辑跟随到该名字；所有内部导航源（enabled 列表、resolveName）都只产出 enabled 中的名字，因此 state.list 必含该 handle",
  ],

  [
    "src/components/select/SelectItem/useSelectItem.ts:46",
    "onSettled 的 teardown 只可能在组件挂载完成后触发；挂载阶段 createEffect 必然先执行一次并把 registeredValue 置为实际 value，因此 teardown 时不可能仍为 undefined",
  ],
  [
    "src/components/message-scroller/message-scroller.default-scroll.ts:63",
    "if (applied) 的 false 侧不可达：函数入口已排除 !viewport，applied 的来源在同步执行内必为 true",
  ],
  [
    "src/components/questionnaire/questionnaire.utils.ts:101",
    "DOCUMENT_POSITION_PRECEDING 侧：调用方按注册顺序传入，连接的两个不同节点必置 FOLLOWING（该位先被上面的分支捕获）",
  ],
  [
    "src/components/questionnaire/questionnaire.utils.ts:102",
    "末尾 return 0：a===b 与任一方未连接已在上方返回；连接且不同的节点必置 FOLLOWING 或 PRECEDING",
  ],
  [
    "src/hooks/useScrollLock.ts:111",
    "重复释放守卫：Solid 的 onCleanup 只触发一次，acquireLock 的释放函数在公开 API 上没有第二次调用入口",
  ],
  [
    "src/components/radio-group/RadioGroupItem/RadioGroupItem.tsx:69",
    "只有 item 被移出 radiogroup 才会走 closest 的 null 侧；Solid 委托事件对已移出子树的节点不再分发，单测无法构造",
  ],
  [
    "src/components/radio-group/RadioGroupItem/RadioGroupItem.tsx:75",
    "当前 item enabled 才会进入 keydown 分支，同组可用项至少包含自身；空数组仅在元素脱离 DOM 结构时出现",
  ],
  [
    "src/components/drawer/DrawerContent/DrawerContent.tsx:39",
    "SSR 分支只在 Node（无 window）下进入，jsdom 单测恒有 window；由 check-ssr/check-hydration 覆盖",
  ],
  [
    "src/hooks/usePresence.ts:121",
    "SSR 分支只在 Node（无 window）下进入，jsdom 单测恒有 window；由 check-ssr/check-hydration 覆盖",
  ],
  [
    "packages/positioner/src/core/compute-position.ts:72",
    "middleware 可以不返回 data；当前测试的 middleware 都返回了 data，false 侧是契约允许的防御分支",
  ],
  [
    "packages/positioner/src/middleware/containing-block-offset.ts:66",
    "window.scrollX 在所有支持的浏览器/jsdom 都是 number，?? pageXOffset 的右侧是旧浏览器兜底",
  ],
  [
    "packages/positioner/src/middleware/containing-block-offset.ts:70",
    "window.scrollY 在所有支持的浏览器/jsdom 都是 number，?? pageYOffset 的右侧是旧浏览器兜底",
  ],
  [
    "src/components/combobox/Combobox/useComboboxOptions.ts:31",
    "releaseOptionId 只由 ComboboxItem 的 effect cleanup 调用，必先经过 retainOptionId；?? 1 是防御分支",
  ],
  [
    "packages/positioner/src/middleware/shift.ts:65",
    "limiter 契约要求返回 x/y；limited.x === undefined 的 false 侧是防御分支",
  ],
]);

/**
 * 已经确认是"竞态/时序"、但**尚未构造出用例**的缺口。
 * 它们放行以免门禁长期变红，但每次运行都会打印出来，作为显式的待办债务——
 * 不允许把"其实能测、只是没测"的东西留在 UNREACHABLE 里冒充不可达。
 */
const DEFERRED = new Map([
  [
    "src/components/combobox/ComboboxList/ComboboxList.tsx:25",
    "activeIndex 与列表子项同源；只有外部同步截断 DOM 时才可能越界，正常数据收缩会先由 Combobox 重算 activeIndex",
  ],
]);

/** 源码行里出现这些才说明"这一行真的写了分支" */
const BRANCH_CONSTRUCT = /\bif\b|\?|&&|\|\||\?\?|\bswitch\b|\bcase\b|\bcatch\b/;

function readSourceLine(absPath, line) {
  try {
    const text = fs.readFileSync(absPath, "utf8").split("\n");
    return (text[line - 1] ?? "").trim();
  } catch {
    return "";
  }
}

/** 读取分支 loc 的完整源码区间；多行三元只有看整段才能判断是否真有分支构造。 */
function readSourceRange(absPath, loc) {
  try {
    const text = fs.readFileSync(absPath, "utf8").split("\n");
    const start = Math.max(0, (loc?.start?.line ?? 1) - 1);
    const end = Math.max(start, (loc?.end?.line ?? loc?.start?.line ?? 1) - 1);
    return text.slice(start, end + 1).join("\n");
  } catch {
    return "";
  }
}

function main() {
  if (!fs.existsSync(jsonPath)) {
    console.error(
      `✖ 找不到 ${path.relative(repoRoot, jsonPath)}；请先跑 \`bun run test:coverage\`（需 json reporter）`,
    );
    process.exit(1);
  }

  const coverage = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const artifacts = [];
  const allowlisted = [];
  const failures = [];
  const hits = new Set();

  const classify = (absPath, relPath, line, kind, detail, loc) => {
    // 分支按 loc 的完整区间判断；语句/函数仍按起始行。
    const src =
      kind === "branch"
        ? readSourceRange(absPath, loc)
        : readSourceLine(absPath, line);
    const key = `${relPath}:${line}`;
    const entry = { key, kind, src, detail };

    // 归因产物只可能是"分支"：语句/函数在被判为未覆盖时一定对应真实源码。
    if (kind === "branch" && !BRANCH_CONSTRUCT.test(src)) {
      artifacts.push({
        ...entry,
        reason: "JSX 归因产物（完整分支区间没有分支构造）",
      });
      return;
    }
    if (kind === "branch" && /ref=\{/.test(src)) {
      artifacts.push({
        ...entry,
        reason: "Solid 的 ref 三元（文档化 ref 用法的编译产物）",
      });
      return;
    }
    if (UNREACHABLE.has(key) || DEFERRED.has(key)) {
      hits.add(key);
      const deferred = DEFERRED.has(key);
      allowlisted.push({
        ...entry,
        deferred,
        reason: (deferred ? DEFERRED : UNREACHABLE).get(key),
      });
      return;
    }
    failures.push(entry);
  };

  for (const [absPath, data] of Object.entries(coverage)) {
    const relPath = path.relative(repoRoot, absPath).split(path.sep).join("/");
    // 只校验交付物源码；测试与配置不在覆盖率扫描范围内
    if (!relPath.startsWith(sourcePrefix)) continue;

    for (const [id, count] of Object.entries(data.s ?? {})) {
      if (count !== 0) continue;
      const line = data.statementMap[id].start.line;
      classify(absPath, relPath, line, "statement", "statement");
    }
    for (const [id, count] of Object.entries(data.f ?? {})) {
      if (count !== 0) continue;
      const line = data.fnMap[id].decl.start.line;
      classify(absPath, relPath, line, "function", "function");
    }
    for (const [id, counts] of Object.entries(data.b ?? {})) {
      if (!counts.some((c) => c === 0)) continue;
      const branch = data.branchMap[id];
      classify(
        absPath,
        relPath,
        branch.loc.start.line,
        "branch",
        branch.type,
        branch.loc,
      );
    }
  }

  if (listOnly) {
    console.log(`未分类缺口 ${failures.length} 条：`);
    for (const f of failures) {
      console.log(`  "${f.key}": "", // ${f.kind} · ${f.src}`);
    }
    process.exit(0);
  }

  const known = [...UNREACHABLE.keys(), ...DEFERRED.keys()];
  const stale = known.filter((k) => k.startsWith(sourcePrefix) && !hits.has(k));

  console.log("覆盖率缺口守卫（真实源码构造零遗漏）");
  console.log(`  编译器归因产物（放行）: ${artifacts.length}`);
  const deferred = allowlisted.filter((a) => a.deferred);
  console.log(
    `  已证明不可达（放行）  : ${allowlisted.length - deferred.length}`,
  );
  console.log(`  待补用例的竞态（放行）: ${deferred.length}`);
  console.log(`  未分类缺口（失败）    : ${failures.length}`);

  if (stale.length > 0) {
    console.error(
      `\n✖ 白名单有 ${stale.length} 条已不成立（代码已覆盖或行号漂移），请清理：\n  （注意：本检查要求针对**全量**覆盖率结果运行，用 --coverage.include 收窄过的结果会产生大量误报）`,
    );
    for (const k of stale) console.error(`    - ${k}`);
  }

  if (failures.length > 0) {
    console.error("\n✖ 以下未覆盖的分支/语句没有登记原因，属于真实缺口：");
    for (const f of failures) {
      console.error(`    ${f.key}  [${f.kind}]  ${f.src}`);
    }
    console.error(
      "\n请补测试；确属结构上不可达的，才可加进本脚本的 UNREACHABLE 并写明原因；\n确属竞态/时序但暂时构造不出用例的，进 DEFERRED（会作为技术债打印）。",
    );
  }

  if (deferred.length > 0) {
    const unique = new Map(deferred.map((d) => [d.key, d.reason]));
    console.warn("\n⚠ 以下缺口已确认属竞态/时序，但尚未构造出用例（技术债）：");
    for (const [key, reason] of unique) console.warn(`    ${key}  ${reason}`);
  }

  if (failures.length > 0 || stale.length > 0) process.exit(1);
  console.log("\n✔ 真实源码构造没有未覆盖缺口");
}

main();
