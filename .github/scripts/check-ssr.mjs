/**
 * SSR 冒烟：在 Node 条件下加载 dist/server 产物，用 renderToString 渲染一组代表性组件，
 * 断言服务端输出里出现关键 data-slot / role。
 *
 * 为什么需要：build 只保证产物文件存在，客户端产物在 Node 里 import 会直接报
 * "Client-only API"；如果服务端分支（isServer / Portal / document 访问）写错，
 * 只有真正跑一次 renderToString 才暴露得出来。CI 在 build 之后执行本脚本。
 */

const { renderToString } = await import("@solidjs/web");
const { createComponent } = await import("solid-js");
const ui = await import("@neut/ui");

// 服务端渲染必须保持纯：以前 Drawer 的 ref/effect 在 render 阶段写 signal，
// 只会在 --conditions=development 下以 [SERVER_WRITE] 警告出现，普通 CI 容易漏掉。
const diagnostics = [];
const originalError = console.error;
console.error = (...args) => {
  const text = args.map(String).join(" ");
  if (/^\[(SERVER_WRITE|REACTIVITY_HALTED)\]/.test(text)) {
    diagnostics.push(text);
  }
  originalError(...args);
};
const { default: ImagePreload } = await import(
  new URL("../../dist/server/components/image/ImagePreload.js", import.meta.url)
);

const cases = [
  {
    name: "Button",
    tree: () => createComponent(ui.Button, { children: "保存" }),
    expect: ['data-slot="button"', "<button"],
  },
  {
    name: "Input",
    tree: () => createComponent(ui.Input, { placeholder: "名称" }),
    expect: ['data-slot="input"', 'placeholder="名称"'],
  },
  {
    name: "Checkbox",
    tree: () => createComponent(ui.Checkbox, { defaultChecked: true }),
    expect: ['data-slot="checkbox"', 'role="checkbox"', 'aria-checked="true"'],
  },
  {
    name: "Accordion",
    // children 用 getter 延迟求值：真实 JSX 里子元素也是在被 Provider 读取时才创建，
    // 直接传数组会在 Provider 建立上下文之前就把子组件跑掉。
    tree: () =>
      createComponent(ui.Accordion, {
        defaultValue: ["a"],
        get children() {
          return createComponent(ui.AccordionItem, {
            value: "a",
            get children() {
              return [
                createComponent(ui.AccordionTrigger, { children: "标题" }),
                createComponent(ui.AccordionContent, { children: "内容" }),
              ];
            },
          });
        },
      }),
    expect: [
      'data-slot="accordion"',
      'data-slot="accordion-trigger"',
      'aria-expanded="true"',
    ],
  },
  {
    name: "Tabs",
    tree: () =>
      createComponent(ui.Tabs, {
        defaultValue: "one",
        get children() {
          return [
            createComponent(ui.TabsList, {
              get children() {
                return createComponent(ui.TabsTrigger, {
                  value: "one",
                  children: "一",
                });
              },
            }),
            createComponent(ui.TabsContent, { value: "one", children: "内容" }),
          ];
        },
      }),
    expect: ['role="tablist"', 'role="tab"', 'aria-selected="true"'],
  },
  {
    name: "Select（关闭态）",
    tree: () =>
      createComponent(ui.Select, {
        defaultValue: "solid",
        get children() {
          return [
            createComponent(ui.SelectTrigger, {
              get children() {
                return createComponent(ui.SelectValue, { placeholder: "选择" });
              },
            }),
            createComponent(ui.SelectContent, {
              get children() {
                return createComponent(ui.SelectItem, {
                  value: "solid",
                  children: "Solid",
                });
              },
            }),
          ];
        },
      }),
    // SelectTrigger 默认渲染 Button，因此 data-slot 是 button（与 shadcn 一致）
    expect: [
      'role="combobox"',
      'aria-haspopup="listbox"',
      'data-slot="button"',
    ],
  },
  {
    name: "Drawer（关闭态，回归：组件体不得读 document）",
    tree: () => createComponent(ui.Drawer, { children: "抽屉" }),
    expect: [],
  },
  {
    name: "DatePicker（关闭态，回归：PopoverContent 不得在 SSR 读 document）",
    tree: () => createComponent(ui.DatePicker, {}),
    expect: ['data-slot="popover-trigger"'],
  },
  {
    name: "TimePicker（关闭态）",
    tree: () => createComponent(ui.TimePicker, {}),
    expect: [],
  },
  {
    name: "Dialog（打开态，回归：useFocusTrap SSR 安全）",
    tree: () =>
      createComponent(ui.Dialog, {
        defaultOpen: true,
        get children() {
          return createComponent(ui.DialogContent, {
            get children() {
              return createComponent(ui.DialogTitle, { children: "标题" });
            },
          });
        },
      }),
    // Portal 内容在服务端不写入输出；这里只验证打开态不再因 document 崩溃。
    expect: ['data-slot="dialog"'],
  },
  {
    name: "Popover（打开态，回归：useFocusTrap SSR 安全）",
    tree: () =>
      createComponent(ui.Popover, {
        defaultOpen: true,
        get children() {
          return [
            createComponent(ui.PopoverTrigger, { children: "打开" }),
            createComponent(ui.PopoverContent, { children: "内容" }),
          ];
        },
      }),
    // Portal 内容在服务端不写入输出；触发按钮能渲染即证明组件体未崩溃。
    expect: ["<button"],
  },
  {
    name: "ImagePreload（SSR 阶段写入 preload link）",
    tree: () =>
      createComponent(ImagePreload, {
        imgAttributes: {
          src: "https://example.com/lcp.png",
          srcSet: undefined,
          sizes: undefined,
          crossorigin: undefined,
          referrerpolicy: undefined,
          fetchpriority: "high",
        },
      }),
    expect: [],
    headExpect: [
      'rel="preload"',
      'as="image"',
      'href="https://example.com/lcp.png"',
      'fetchpriority="high"',
    ],
  },
  {
    name: "Card",
    tree: () =>
      createComponent(ui.Card, {
        children: createComponent(ui.CardHeader, {
          children: createComponent(ui.CardTitle, { children: "标题" }),
        }),
      }),
    expect: ['data-slot="card"', "标题"],
  },
];

// 所有公开入口都必须能在 Node 下 import：任何顶层 document/window 访问都会在这里炸。
const { readdirSync, existsSync } = await import("node:fs");
const path = await import("node:path");
const serverRoot = path.resolve(import.meta.dirname, "../../dist/server");
const entries = [];
if (existsSync(path.join(serverRoot, "components"))) {
  for (const dir of readdirSync(path.join(serverRoot, "components"))) {
    const indexPath = path.join(serverRoot, "components", dir, "index.js");
    if (existsSync(indexPath)) entries.push(indexPath);
  }
}
for (const extra of ["hooks/index.js", "utils/index.js", "index.js"]) {
  const file = path.join(serverRoot, extra);
  if (existsSync(file)) entries.push(file);
}

let failed = 0;
for (const entry of entries) {
  try {
    await import(entry);
  } catch (error) {
    failed += 1;
    console.error(
      `✖ SSR 入口 import 失败：${path.relative(serverRoot, entry)}`,
    );
    console.error(error);
  }
}
console.log(`✔ ${entries.length} 个服务端入口可 import`);
for (const testCase of cases) {
  let html;
  let head = "";
  try {
    html = renderToString(testCase.tree, {
      onHead: (value) => {
        head += value;
      },
    });
  } catch (error) {
    failed += 1;
    console.error(`✖ SSR 渲染失败：${testCase.name}`);
    console.error(error);
    continue;
  }
  const missing = testCase.expect.filter((needle) => !html.includes(needle));
  const missingHead = (testCase.headExpect ?? []).filter(
    (needle) => !head.includes(needle),
  );
  if (missing.length > 0 || missingHead.length > 0) {
    failed += 1;
    console.error(
      `✖ SSR 输出缺少标记：${testCase.name} -> ${[...missing, ...missingHead].join(", ")}`,
    );
    console.error(html.slice(0, 500));
    continue;
  }
  console.log(`✔ ${testCase.name}`);
}

console.error = originalError;
if (diagnostics.length > 0) {
  console.error(
    `\nSSR 渲染出现 ${diagnostics.length} 条服务端诊断：\n${diagnostics.join("\n")}`,
  );
  process.exit(1);
}
if (failed > 0) {
  console.error(`\nSSR 冒烟失败：${failed}/${cases.length}`);
  process.exit(1);
}
console.log(`\nSSR 冒烟通过：${cases.length}/${cases.length}`);
