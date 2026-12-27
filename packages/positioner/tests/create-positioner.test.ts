import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asDOMRect, rect } from "~tests/test-utils";
import { createPositioner } from "@neut/positioner/create-positioner";
import { offset } from "@neut/positioner/middleware/offset";

function elementWithRect(r: ReturnType<typeof rect>): HTMLElement {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => asDOMRect(r);
  document.body.appendChild(el);
  return el;
}

const REF = rect(100, 100, 50, 20);
const FLOATING = rect(0, 0, 200, 80);

describe("createPositioner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("未就绪时不定位（isPositioned 为 false）", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => undefined,
        () => undefined,
      ),
    );

    expect(result.isPositioned()).toBe(false);

    cleanup();
  });

  it("参考元素就绪后完成首次定位", () => {
    const reference = elementWithRect(REF);
    const floating = elementWithRect(FLOATING);

    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => reference,
        () => floating,
      ),
    );

    expect(result.isPositioned()).toBe(true);
    // bottom 居中：100 + 25 - 100 = 25；100 + 20 = 120
    expect(result.x()).toBe(25);
    expect(result.y()).toBe(120);

    cleanup();
  });

  it("默认 placement 为 bottom", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
      ),
    );

    expect(result.placement()).toBe("bottom");

    cleanup();
  });

  it("默认 strategy 为 absolute", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
      ),
    );

    expect(result.strategy()).toBe("absolute");

    cleanup();
  });

  it("尊重传入的 placement 与 strategy", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { placement: "right-start", strategy: "fixed" },
      ),
    );

    expect(result.placement()).toBe("right-start");
    expect(result.strategy()).toBe("fixed");

    cleanup();
  });

  it("middleware 会生效", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { placement: "bottom", middleware: [offset(10)] },
      ),
    );

    // 120 + 10
    expect(result.y()).toBe(130);

    cleanup();
  });

  it("middleware 的 data 暴露在 middlewareData 上", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        {
          middleware: [{ name: "mark", fn: () => ({ data: { ok: 1 } }) }],
        },
      ),
    );

    expect(result.middlewareData()).toEqual({ mark: { ok: 1 } });

    cleanup();
  });

  it("floating 卸载后清空 middlewareData，避免 hide 残留成死锁", async () => {
    const reference = elementWithRect(REF);
    const [floatingEl, setFloatingEl] = createSignal<HTMLElement | undefined>(
      elementWithRect(FLOATING),
    );

    const { result, cleanup } = renderHook(() =>
      createPositioner(() => reference, floatingEl, {
        middleware: [{ name: "mark", fn: () => ({ data: { hidden: true } }) }],
      }),
    );

    expect(result.middlewareData()).toEqual({ mark: { hidden: true } });

    setFloatingEl(undefined);
    await Promise.resolve();

    expect(result.isPositioned()).toBe(false);
    expect(result.middlewareData()).toEqual({});

    cleanup();
  });

  it("floatingStyles 用 transform 表达坐标并取整", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(rect(100.4, 100.6, 50, 20)),
        () => elementWithRect(FLOATING),
        { placement: "bottom" },
      ),
    );

    const styles = result.floatingStyles();
    expect(styles.position).toBe("absolute");
    expect(styles.top).toBe("0px");
    expect(styles.left).toBe("0px");
    expect(styles.transform).toMatch(/^translate\(-?\d+px, -?\d+px\)$/);

    cleanup();
  });

  it("floatingStyles 的 position 跟随 strategy", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { strategy: "fixed" },
      ),
    );

    expect(result.floatingStyles().position).toBe("fixed");

    cleanup();
  });

  it("update 可手动触发重新计算", () => {
    const floating = elementWithRect(FLOATING);
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => floating,
        {
          // right 垂直居中，y 会随 floating 高度变化
          placement: "right",
        },
      ),
    );

    // cy - 80/2 = 110 - 40 = 70
    expect(result.y()).toBe(70);

    floating.getBoundingClientRect = () => asDOMRect(rect(0, 0, 200, 200));
    result.update();
    flush();

    // cy - 200/2 = 110 - 100 = 10
    expect(result.y()).toBe(10);

    cleanup();
  });

  it("元素缺失时 update 会把 isPositioned 置为 false", () => {
    const [reference, setReference] = createSignal<HTMLElement | undefined>(
      elementWithRect(REF),
    );
    const floating = elementWithRect(FLOATING);
    const { result, cleanup } = renderHook(() =>
      createPositioner(reference, () => floating),
    );

    expect(result.isPositioned()).toBe(true);

    setReference(undefined);

    flush();
    result.update();
    flush();

    expect(result.isPositioned()).toBe(false);

    cleanup();
  });

  it("响应式 placement 变化时重新计算", () => {
    const [placement, setPlacement] = createSignal<"bottom" | "top">("bottom");
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { placement },
      ),
    );

    expect(result.placement()).toBe("bottom");

    setPlacement("top");

    flush();

    // top 时 y = 100 - 80 = 20
    expect(result.placement()).toBe("top");
    expect(result.y()).toBe(20);

    cleanup();
  });

  it("响应式 strategy 变化时重新计算", () => {
    const [strategy, setStrategy] = createSignal<"absolute" | "fixed">(
      "absolute",
    );
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { strategy },
      ),
    );

    expect(result.strategy()).toBe("absolute");

    setStrategy("fixed");

    flush();

    expect(result.strategy()).toBe("fixed");

    cleanup();
  });

  it("响应式 middleware 变化时重新计算", () => {
    const [mws, setMws] = createSignal([offset(0)]);
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { placement: "bottom", middleware: mws },
      ),
    );

    expect(result.y()).toBe(120);

    setMws([offset(30)]);

    flush();

    expect(result.y()).toBe(150);

    cleanup();
  });

  it("arrow 中间件的 data 通过 arrow 访问器暴露", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        {
          middleware: [
            { name: "arrow", fn: () => ({ data: { x: 12, side: "top" } }) },
          ],
        },
      ),
    );

    expect(result.arrow()).toEqual({ x: 12, side: "top" });
    cleanup();
  });

  it("响应式 strategy 变化会反映到返回的 strategy", () => {
    const [strategy, setStrategy] = createSignal<"fixed" | "absolute">("fixed");
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { strategy },
      ),
    );

    expect(result.strategy()).toBe("fixed");
    setStrategy("absolute");
    flush();
    expect(result.strategy()).toBe("absolute");
    cleanup();
  });

  it("响应式 middleware 变化时不重挂 autoUpdate", () => {
    const [mws, setMws] = createSignal([offset(0)]);
    const addSpy = vi.spyOn(window, "addEventListener");
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        { placement: "bottom", middleware: mws },
      ),
    );
    const resizeCalls = () =>
      addSpy.mock.calls.filter(([type]) => type === "resize").length;
    const before = resizeCalls();

    setMws([offset(30)]);
    flush();

    expect(result.y()).toBe(150);
    expect(resizeCalls()).toBe(before);

    cleanup();
  });

  it("middlewareData 派生细粒度访问器", () => {
    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => elementWithRect(REF),
        () => elementWithRect(FLOATING),
        {
          middleware: [
            {
              name: "hide",
              fn: () => ({ data: { referenceHidden: true, escaped: true } }),
            },
            { name: "matchWidth", fn: () => ({ data: { width: 320 } }) },
            { name: "itemAlign", fn: () => ({ data: { panelHeight: 240 } }) },
          ],
        },
      ),
    );

    expect(result.referenceHidden()).toBe(true);
    expect(result.escaped()).toBe(true);
    expect(result.matchWidth()).toBe(320);
    expect(result.itemAlignPanelHeight()).toBe(240);
    cleanup();
  });

  it("autoUpdate=false 时不附加自动更新", () => {
    const reference = elementWithRect(REF);
    const floating = elementWithRect(FLOATING);
    const addSpy = vi.spyOn(window, "addEventListener");

    const { cleanup } = renderHook(() =>
      createPositioner(
        () => reference,
        () => floating,
        {
          autoUpdate: false,
        },
      ),
    );

    expect(addSpy.mock.calls.some(([type]) => type === "resize")).toBe(false);

    cleanup();
  });

  it("默认开启 autoUpdate（注册 window resize）", () => {
    const reference = elementWithRect(REF);
    const floating = elementWithRect(FLOATING);
    const addSpy = vi.spyOn(window, "addEventListener");

    const { cleanup } = renderHook(() =>
      createPositioner(
        () => reference,
        () => floating,
      ),
    );

    expect(addSpy.mock.calls.some(([type]) => type === "resize")).toBe(true);

    cleanup();
  });

  it("autoUpdate accessor 变化时解绑/重挂订阅", () => {
    const reference = elementWithRect(REF);
    const floating = elementWithRect(FLOATING);
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const [enabled, setEnabled] = createSignal(true);

    const { cleanup } = renderHook(() =>
      createPositioner(
        () => reference,
        () => floating,
        {
          autoUpdate: () => enabled(),
        },
      ),
    );

    const resizeAdds = () =>
      addSpy.mock.calls.filter(([type]) => type === "resize").length;
    const resizeRemoves = () =>
      removeSpy.mock.calls.filter(([type]) => type === "resize").length;
    expect(resizeAdds()).toBe(1);

    setEnabled(false);
    flush();
    expect(resizeRemoves()).toBe(1);

    setEnabled(true);
    flush();
    expect(resizeAdds()).toBe(2);

    cleanup();
  });

  it("autoUpdate 从关闭恢复为开启时立即重新定位", () => {
    const reference = elementWithRect(REF);
    const floating = elementWithRect(FLOATING);
    const [enabled, setEnabled] = createSignal(false);

    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => reference,
        () => floating,
        {
          autoUpdate: () => enabled(),
        },
      ),
    );

    // 初始 bottom 居中：100 + 25 - 100 = 25
    expect(result.x()).toBe(25);

    reference.getBoundingClientRect = () => asDOMRect(rect(400, 100, 50, 20));
    setEnabled(true);
    flush();

    // 400 + 25 - 100 = 325；若只重挂监听而不立即重算会停留在 25
    expect(result.x()).toBe(325);
    cleanup();
  });

  it("autoUpdate 可传细粒度配置", () => {
    const reference = elementWithRect(REF);
    const floating = elementWithRect(FLOATING);

    const { result, cleanup } = renderHook(() =>
      createPositioner(
        () => reference,
        () => floating,
        {
          autoUpdate: { ancestorScroll: false },
        },
      ),
    );

    expect(result.isPositioned()).toBe(true);

    cleanup();
  });
});
