import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Slider } from "~/components/slider/Slider";
import { SliderControl } from "~/components/slider/SliderControl";
import { SliderThumb } from "~/components/slider/SliderThumb";
import { createSignal, flush } from "solid-js";

/** 取根元素 */
function root(container: HTMLElement): HTMLElement {
  return container.querySelector('[data-slot="slider"]') as HTMLElement;
}

function thumbs(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll('[data-slot="slider-thumb"]'),
  ) as HTMLElement[];
}

describe("Slider", () => {
  it("默认横向渲染根节点，并写出 data-slot / data-orientation", () => {
    const { container } = render(() => <Slider defaultValue={30} />);

    flush();

    expect(root(container)).toHaveAttribute("data-slot", "slider");
    flush();
    expect(root(container)).toHaveAttribute("data-orientation", "horizontal");
  });

  it("orientation=vertical 时根节点写 data-orientation=vertical", () => {
    const { container } = render(() => (
      <Slider defaultValue={30} orientation="vertical" />
    ));

    flush();

    expect(root(container)).toHaveAttribute("data-orientation", "vertical");
  });

  it("单值渲染 1 个 thumb，数组值渲染同等数量的 thumb", () => {
    const single = render(() => <Slider defaultValue={30} />);
    flush();
    expect(thumbs(single.container)).toHaveLength(1);

    const range = render(() => <Slider defaultValue={[20, 60]} />);
    flush();
    expect(thumbs(range.container)).toHaveLength(2);
  });

  it("thumb 按索引递增排列，并带上自己的 data-index", () => {
    const { container } = render(() => <Slider defaultValue={[20, 60]} />);

    flush();

    expect(thumbs(container).map((el) => el.dataset.index)).toEqual(["0", "1"]);
  });

  it("组合出 control / track / indicator 三层结构", () => {
    const { container } = render(() => <Slider defaultValue={30} />);

    const track = container.querySelector(
      '[data-slot="slider-track"]',
    ) as HTMLElement;
    flush();
    expect(track).not.toBeNull();
    flush();
    expect(track.parentElement).toHaveAttribute(
      "data-orientation",
      "horizontal",
    );
    flush();
    expect(
      container.querySelector('[data-slot="slider-range"]'),
    ).toBeInTheDocument();
  });

  it("透传 class、classList 与其余原生属性", () => {
    const { container } = render(() => (
      <Slider
        defaultValue={30}
        class={["my-slider", { "is-active": true, "is-off": false }]}
        data-testid="volume"
        aria-label="音量"
      />
    ));

    flush();

    expect(root(container)).toHaveClass("my-slider");
    flush();
    expect(root(container)).toHaveClass("is-active");
    flush();
    expect(root(container)).not.toHaveClass("is-off");
    flush();
    expect(root(container)).toHaveAttribute("data-testid", "volume");
    flush();
    expect(root(container)).toHaveAttribute("aria-label", "音量");
  });
});

describe("Slider - 可访问名称", () => {
  it("根 aria-label 时写 role=group，并给自动生成的 thumb 合成名称", () => {
    const { container } = render(() => (
      <Slider defaultValue={30} aria-label="音量" />
    ));

    flush();

    expect(root(container)).toHaveAttribute("role", "group");
    flush();
    expect(thumbs(container)[0]).toHaveAttribute("aria-label", "音量");
  });

  it("多 thumb 时名称带序号，避免同名", () => {
    const { container } = render(() => (
      <Slider defaultValue={[20, 60]} aria-label="价格区间" />
    ));

    flush();

    expect(
      thumbs(container).map((el) => el.getAttribute("aria-label")),
    ).toEqual(["价格区间 1", "价格区间 2"]);
  });

  it("根 aria-labelledby 时自动 thumb 继承关联", () => {
    const { container } = render(() => (
      <div>
        <span id="volume-label">音量</span>
        <Slider defaultValue={30} aria-labelledby="volume-label" />
      </div>
    ));

    flush();

    expect(thumbs(container)[0]).toHaveAttribute(
      "aria-labelledby",
      "volume-label",
    );
  });

  it("没有可访问名称时不加 role=group", () => {
    const { container } = render(() => <Slider defaultValue={30} />);

    flush();

    expect(root(container)).not.toHaveAttribute("role");
  });
});

describe("Slider - 组合式用法", () => {
  it("传 children 时按调用方的结构渲染，不再自动生成 thumb", () => {
    const { container } = render(() => (
      <Slider defaultValue={30} aria-label="音量">
        <SliderControl class="custom-control">
          <SliderThumb index={0} aria-label="音量" class="custom-thumb" />
        </SliderControl>
      </Slider>
    ));

    flush();

    expect(container.querySelector(".custom-control")).not.toBeNull();
    flush();
    expect(thumbs(container)).toHaveLength(1);
    flush();
    expect(thumbs(container)[0]).toHaveClass("custom-thumb");
    flush();
    expect(container.querySelector('[data-slot="slider-track"]')).toBeNull();
  });

  it("children 为 false 时仍回退到默认结构", () => {
    const { container } = render(() => (
      <Slider defaultValue={30}>{false}</Slider>
    ));

    flush();

    expect(thumbs(container)).toHaveLength(1);
    flush();
    expect(
      container.querySelector('[data-slot="slider-control"]'),
    ).not.toBeNull();
  });
});

describe("Slider - 默认值与数值精度", () => {
  it("默认 props 显式传 undefined 时仍按默认值工作", () => {
    const { container } = render(() => (
      <Slider
        defaultValue={30}
        min={undefined}
        max={undefined}
        step={undefined}
        orientation={undefined}
        dir={undefined}
        disabled={undefined}
        aria-label="音量"
      />
    ));
    const thumb = thumbs(container)[0]!;

    flush();

    expect(root(container)).toHaveAttribute("data-orientation", "horizontal");
    expect(root(container)).toHaveAttribute("dir", "ltr");
    expect(thumb).toHaveAttribute("aria-valuemin", "0");
    expect(thumb).toHaveAttribute("aria-valuemax", "100");
    expect(thumb).toHaveAttribute("aria-valuenow", "30");

    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    flush();

    expect(thumb).toHaveAttribute("aria-valuenow", "31");
  });

  it("min 小数位多于 step 时仍精确吸附到 step 网格", () => {
    const { container } = render(() => (
      <Slider min={0.25} max={1.25} step={0.5} defaultValue={0.75} />
    ));
    const thumb = thumbs(container)[0]!;

    flush();

    fireEvent.keyDown(thumb, { key: "ArrowLeft" });
    flush();
    expect(thumb).toHaveAttribute("aria-valuenow", "0.25");

    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    flush();
    expect(thumb).toHaveAttribute("aria-valuenow", "0.75");
  });
});

describe("Slider - 响应式默认值快照（回归）", () => {
  it("父级用 signal 传 defaultValue：初值生效，后续改 default 不覆盖本地拖动结果", () => {
    const [defaultValue, setDefaultValue] = createSignal<number[]>([20, 60]);
    const { container } = render(() => (
      <Slider defaultValue={defaultValue()} aria-label="价格区间" />
    ));

    flush();
    expect(thumbs(container)).toHaveLength(2);
    expect(thumbs(container)[0]).toHaveAttribute("aria-valuenow", "20");

    fireEvent.keyDown(thumbs(container)[0]!, { key: "ArrowRight" });
    flush();
    expect(thumbs(container)[0]).toHaveAttribute("aria-valuenow", "21");

    setDefaultValue([40, 80]);
    flush();

    expect(thumbs(container)).toHaveLength(2);
    expect(thumbs(container)[0]).toHaveAttribute("aria-valuenow", "21");
    expect(thumbs(container)[1]).toHaveAttribute("aria-valuenow", "60");
  });
});
