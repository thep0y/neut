import { onSettled } from "solid-js";

// ─── 字体配置表 ────────────────────────────────────────────────
const FONT_MAP = {
  en: { family: "Inter", weights: "400;500;700" },
  fr: { family: "Inter", weights: "400;500;700" },
  de: { family: "Inter", weights: "400;500;700" },
  ru: { family: "Noto+Sans", weights: "400;500;700" },
  "zh-hans": { family: "Noto+Sans+SC", weights: "400;500;700" },
  "zh-hant": { family: "Noto+Sans+TC", weights: "400;500;700" },
  ja: { family: "Noto+Sans+JP", weights: "400;500;700" },
  ko: { family: "Noto+Sans+KR", weights: "400;500;700" },
  hi: { family: "Noto+Sans+Devanagari", weights: "400;500;700" },
  th: { family: "Noto+Sans+Thai", weights: "400;500;700" },
  bn: { family: "Noto+Sans+Bengali", weights: "400;500;700" },
  ar: { family: "Noto+Sans+Arabic", weights: "400;500;700" },
  he: { family: "Noto+Sans+Hebrew", weights: "400;500;700" },
  fa: { family: "Noto+Sans+Arabic", weights: "400;500;700" },
} as const satisfies Record<string, { family: string; weights: string }>;

export type Lang = keyof typeof FONT_MAP;

// ─── 已加载字体缓存（模块级单例，避免重复插入） ──────────────
const loaded = new Set<string>();

function filterValidLangs(langs: string[]): Lang[] {
  return langs.filter((lang): lang is Lang => {
    if (lang in FONT_MAP) return true;
    if (!import.meta.env.PROD) {
      console.warn(
        `[useFontLoader] unsupported lang: "${lang}". ` +
          `Supported values: ${Object.keys(FONT_MAP).join(", ")}`,
      );
    }
    return false;
  });
}

export interface UseFontLoaderOptions {
  /**
   * 要加载的字体对应的语言
   *
   * 默认为`en`
   */
  langs?: Lang | Lang[];

  /**
   * 指定 data-lang 写入的目标元素。
   * - 传入 ref：仅在该元素上生效，适合局部语言切换。
   * - 不传（undefined）：写入 ，全局生效。
   * 卸载时自动恢复目标元素的原始 data-lang 值。
   *
   * apply 为 false 时此选项无效。
   */
  targetRef?: HTMLElement;

  /**
   * 是否将 data-lang 写入目标元素以应用字体样式。
   * - true（默认）：写入 data-lang，字体立即生效。
   * - false：仅预加载字体资源，不修改任何 DOM，
   *   适合提前预热用户可能切换到的语言字体。
   * @default
   */
  apply?: boolean;
}

/* ----------------------------------------------------------------
   工具：插入 Google Fonts
   ---------------------------------------------------------------- */
function loadGoogleFonts(langs: Lang[]): void {
  const toLoad = langs.filter((lang) => !loaded.has(FONT_MAP[lang].family));
  if (toLoad.length === 0) return;

  const families = [
    ...new Set(
      toLoad.map((lang) => {
        const { family, weights } = FONT_MAP[lang];
        return `family=${family}:wght@${weights}`;
      }),
    ),
  ];

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;

  document.head.appendChild(link);
  for (const lang of toLoad) {
    loaded.add(FONT_MAP[lang].family);
  }
}

// 多个 hook 可能同时作用在 documentElement 上；用栈记录每个元素上的语言，
// 卸载时只移除自己那一层，避免 A 卸载把 B 正在用的 data-lang 删掉。
const languageStacks = new WeakMap<
  Element,
  { original: string | null; stack: string[] }
>();

function applyLanguage(el: Element, lang: string): () => void {
  const state = languageStacks.get(el) ?? {
    original: el.getAttribute("data-lang"),
    stack: [],
  };
  languageStacks.set(el, state);
  state.stack.push(lang);
  el.setAttribute("data-lang", lang);

  return () => {
    const index = state.stack.lastIndexOf(lang);
    if (index !== -1) state.stack.splice(index, 1);
    if (state.stack.length > 0) {
      el.setAttribute("data-lang", state.stack[state.stack.length - 1]!);
      return;
    }
    languageStacks.delete(el);
    if (state.original === null) el.removeAttribute("data-lang");
    else el.setAttribute("data-lang", state.original);
  };
}

// ─── Hook ─────────────────────────────────────────────────────
export function useFontLoader(options?: UseFontLoaderOptions) {
  const { langs = "en", targetRef, apply = true } = options ?? {};

  const langList = Array.isArray(langs) ? langs : [langs];
  const validLangs = filterValidLangs(langList);

  // 这两项只依赖调用时传入的静态 options（langs / targetRef / apply），
  // 不是响应式来源，因此用一次性的 setup + teardown，而不是 effect。
  // targetRef 的 documentElement 兜底必须放到 settle 阶段：默认参数会在
  // SSR 调用 hook 时立即求值，而服务端没有 document。
  onSettled(() => {
    loadGoogleFonts(validLangs);

    if (!apply || validLangs.length === 0) return;
    const el = targetRef ?? document.documentElement;
    return applyLanguage(el, validLangs[0]!);
  });
}
