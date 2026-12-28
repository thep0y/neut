import { render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { Show, createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Combobox } from "~/components/combobox/Combobox/Combobox";
import { ComboboxContent } from "~/components/combobox/ComboboxContent/ComboboxContent";
import { ComboboxInput } from "~/components/combobox/ComboboxInput/ComboboxInput";
import { ComboboxItem } from "~/components/combobox/ComboboxItem/ComboboxItem";
import { ComboboxList } from "~/components/combobox/ComboboxList/ComboboxList";
import {
  bySlot,
  comboboxInput,
  comboboxOptions,
  renderCombobox,
} from "../test-utils";

/**
 * `Combobox` 根组件：开关维度、`items` 形态判定、默认 `itemToStringValue`、
 * 滚动锁（`lockScroll`）。
 *
 * 过滤/选中/键盘等组合行为在 `combobox.integration.test.tsx` 与各子组件用例里覆盖。
 */
function panel(options: Parameters<typeof renderCombobox>[0]) {
  return renderCombobox(options, () => (
    <ComboboxContent>
      <ComboboxList>
        {(item: any) => (
          <ComboboxItem value={item}>{String(item)}</ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxContent>
  ));
}

describe("Combobox - option id 引用", () => {
  it("同 value 的多个 item 移除一个时保留另一个的 id", () => {
    function Duplicate() {
      const [show, setShow] = createSignal(true);
      return (
        <>
          <ComboboxItem value="dup">A</ComboboxItem>
          <Show when={show()}>
            <ComboboxItem value="dup">B</ComboboxItem>
          </Show>
          <button
            type="button"
            data-testid="drop"
            onClick={() => setShow(false)}
          >
            移除
          </button>
        </>
      );
    }

    renderCombobox({ open: true, items: ["dup"] }, () => (
      <ComboboxContent>
        <Duplicate />
      </ComboboxContent>
    ));
    flush();
    expect(comboboxOptions()).toHaveLength(2);

    document.querySelector<HTMLButtonElement>('[data-testid="drop"]')!.click();
    flush();

    expect(comboboxOptions()).toHaveLength(1);
    expect(comboboxOptions()[0]).toHaveAttribute("id");
  });
});

describe("Combobox - 开关", () => {
  it("open=false 时面板不挂载", () => {
    panel({ open: false, items: ["apple", "banana"] });

    flush();

    expect(bySlot("combobox-content")).toBeNull();
    flush();
    expect(comboboxOptions()).toHaveLength(0);
  });

  it("defaultOpen 非受控初始打开并渲染全部选项", () => {
    panel({ defaultOpen: true, items: ["apple", "banana"] });

    flush();

    expect(bySlot("combobox-content")).not.toBeNull();
    flush();
    expect(comboboxOptions().map((o) => o.textContent)).toEqual([
      "apple",
      "banana",
    ]);
  });
});

describe("Combobox - items 形态", () => {
  it("默认 itemToStringValue 用 String() 展示数字值", () => {
    renderCombobox({ items: [1, 2, 3], defaultValue: 2 }, () => (
      <ComboboxInput />
    ));

    flush();

    expect(comboboxInput().value).toBe("2");
  });

  it("只有带 items 数组的对象才算分组；数字/字符串/普通对象都不算", () => {
    panel({ open: true, items: [0, "a", { label: "x" }] });

    flush();

    expect(comboboxOptions()).toHaveLength(3);
  });

  it("条目为 null 时不误判为分组", () => {
    panel({ open: true, items: [null, "a"] });

    flush();

    expect(comboboxOptions()).toHaveLength(2);
    flush();
    expect(comboboxOptions()[0]).toHaveTextContent("null");
  });
});

describe("Combobox - 滚动锁", () => {
  it("打开时默认锁住页面滚动（body overflowY hidden）", () => {
    renderCombobox({ open: true, items: ["apple"] }, () => <ComboboxInput />);

    flush();

    expect(document.body.style.overflowY).toBe("hidden");
  });

  it("lockScroll=false 时打开不锁页面滚动", () => {
    renderCombobox({ open: true, lockScroll: false, items: ["apple"] }, () => (
      <ComboboxInput />
    ));

    flush();

    expect(document.body.style.overflowY).toBe("");
  });

  it("关闭后恢复页面滚动", async () => {
    const [open, setOpen] = createSignal(true);
    render(() => (
      <Combobox items={["apple"]} open={open()}>
        <ComboboxInput />
      </Combobox>
    ));
    flush();
    expect(document.body.style.overflowY).toBe("hidden");

    setOpen(false);
    await Promise.resolve();

    flush();

    expect(document.body.style.overflowY).toBe("");
  });
});

describe("Combobox - 受控 value", () => {
  it("value=null 时输入框为空且没有选中项", () => {
    renderCombobox(
      { open: true, items: ["apple", "banana"], value: null },
      () => (
        <>
          <ComboboxInput />
          <ComboboxContent>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem value={item}>{item}</ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </>
      ),
    );

    flush();

    expect(comboboxInput().value).toBe("");
    flush();
    expect(
      comboboxOptions().map((o) => o.getAttribute("aria-selected")),
    ).toEqual(["false", "false"]);
  });

  it("非受控 defaultValue 未传时内部值为 undefined", () => {
    renderCombobox({ open: true, items: ["apple"] }, () => (
      <>
        <ComboboxInput />
        <ComboboxContent>
          <ComboboxList>
            {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
          </ComboboxList>
        </ComboboxContent>
      </>
    ));

    flush();

    expect(comboboxInput().value).toBe("");
    flush();
    expect(comboboxOptions()[0]).toHaveAttribute("aria-selected", "false");
  });
});

describe("Combobox - 响应式默认值快照（回归）", () => {
  it("父级用 signal 传 defaultValue/defaultOpen：初值生效，后续改 default 不覆盖本地状态", async () => {
    const [defaultValue, setDefaultValue] = createSignal<string | undefined>(
      "apple",
    );
    const [defaultOpen, setDefaultOpen] = createSignal(true);
    render(() => (
      <Combobox
        items={["apple", "banana", "cherry"]}
        defaultValue={defaultValue()}
        defaultOpen={defaultOpen()}
      >
        <ComboboxInput />
        <ComboboxContent>
          <ComboboxList>
            {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    ));
    flush();
    expect(comboboxInput().value).toBe("apple");
    expect(bySlot("combobox-content")).not.toBeNull();

    const user = userEvent.setup();
    await user.click(comboboxOptions()[1]!);
    flush();
    expect(comboboxInput().value).toBe("banana");
    expect(bySlot("combobox-content")).toHaveAttribute("data-closed", "");
    expect(bySlot("combobox-content")).not.toHaveAttribute("data-open");

    setDefaultValue("cherry");
    flush();
    expect(comboboxInput().value).toBe("banana");

    setDefaultOpen(false);
    flush();
    setDefaultOpen(true);
    flush();
    expect(bySlot("combobox-content")).toHaveAttribute("data-closed", "");
    expect(bySlot("combobox-content")).not.toHaveAttribute("data-open");
  });
});
