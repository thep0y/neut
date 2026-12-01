import fs from "node:fs";
import { JSDOM } from "jsdom";

const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const html = payload.html;

// 先搭好浏览器全局，再动态 import client 条件产物：Solid 的 client runtime
// 会在模块初始化阶段读 window/document。
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  pretendToBeVisual: true,
  url: "http://localhost/",
});
const globals = [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "Node",
  "Element",
  "HTMLElement",
  "SVGElement",
  "DocumentFragment",
  "Text",
  "Comment",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
  "CustomEvent",
  "MutationObserver",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
];
// jsdom 没有 ResizeObserver / IntersectionObserver：给组件里合法的观察逻辑一个空实现。
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
// jsdom 没有 CSS.escape；组件用它拼接 querySelector。
if (!globalThis.CSS) {
  globalThis.CSS = {
    escape: (value) =>
      String(value).replace(/[^a-zA-Z0-9_-]/g, (char) => `\\${char}`),
  };
}
if (!dom.window.CSS) dom.window.CSS = globalThis.CSS;

Object.defineProperty(globalThis, "ResizeObserver", {
  value: dom.window.ResizeObserver ?? ResizeObserverStub,
  configurable: true,
});
Object.defineProperty(globalThis, "IntersectionObserver", {
  value: dom.window.IntersectionObserver ?? IntersectionObserverStub,
  configurable: true,
});

for (const key of globals) {
  const value = dom.window[key];
  try {
    Object.defineProperty(globalThis, key, {
      value: typeof value === "function" ? value.bind(dom.window) : value,
      configurable: true,
      writable: true,
    });
  } catch {
    globalThis[key] = value;
  }
}

const errors = [];
const originalWarn = console.warn;
const originalError = console.error;
console.warn = (...args) => {
  errors.push(args.map(String).join(" "));
  originalWarn(...args);
};
console.error = (...args) => {
  errors.push(args.map(String).join(" "));
  originalError(...args);
};

// 执行服务端生成的 hydration bootstrap，初始化 _$HY 与事件委托。
for (const match of payload.bootstrap.matchAll(
  /<script[^>]*>([\s\S]*?)<\/script>/g,
)) {
  dom.window.eval(match[1]);
}

const { hydrate } = await import("@solidjs/web");
const { flush } = await import("solid-js");
const ui = await import("../../dist/index.js");
const { createCases } = await import("./hydration-cases.mjs");

let passed = 0;
for (const item of createCases(ui)) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  container.innerHTML = html[item.name];

  let dispose;
  try {
    dispose = hydrate(item.render, container);
  } catch (error) {
    throw new Error(`${item.name} hydrate 抛错：${error?.stack ?? error}`);
  }
  flush();

  if (item.interact) {
    const ok = await item.interact(container);
    await new Promise((resolve) => setTimeout(resolve, 20));
    flush();
    if (!ok) throw new Error(`${item.name} hydrate 后交互未生效`);
  }

  if (item.name === "Counter") {
    const button = container.querySelector("button");
    button?.click();
    flush();
    if (!container.textContent?.includes("计数 1")) {
      throw new Error("Counter hydrate 后事件未生效");
    }
  }

  dispose();
  container.remove();
  passed++;
}

console.warn = originalWarn;
console.error = originalError;

if (errors.length > 0) {
  throw new Error(
    `hydration 期间出现 ${errors.length} 条 console 警告/错误：\n${errors.join("\n")}`,
  );
}

console.log(`hydration 冒烟通过：${passed}/${Object.keys(html).length}`);
