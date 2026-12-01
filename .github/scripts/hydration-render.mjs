import fs from "node:fs";
import { createComponent } from "solid-js";
import { HydrationScript, renderToString } from "@solidjs/web";
import * as ui from "../../dist/server/index.js";
import { createCases } from "./hydration-cases.mjs";

const html = {};
for (const item of createCases(ui)) {
  html[item.name] = renderToString(item.render);
}
const bootstrap = renderToString(() =>
  createComponent(HydrationScript, {
    eventNames: [
      "click",
      "input",
      "change",
      "keydown",
      "keyup",
      "pointerdown",
      "pointerup",
      "pointerenter",
      "pointerleave",
      "focusin",
      "focusout",
      "mouseenter",
      "mouseleave",
    ],
  }),
);
fs.writeFileSync(process.argv[2], JSON.stringify({ bootstrap, html }));
console.log(`SSR 渲染完成：${Object.keys(html).length} 个用例`);
