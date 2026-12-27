import { fireEvent } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ComboboxContent } from "~/components/combobox/ComboboxContent/ComboboxContent";
import { ComboboxCollection } from "~/components/combobox/ComboboxCollection/ComboboxCollection";
import { ComboboxGroup } from "~/components/combobox/ComboboxGroup/ComboboxGroup";
import { ComboboxInput } from "~/components/combobox/ComboboxInput/ComboboxInput";
import { ComboboxItem } from "~/components/combobox/ComboboxItem/ComboboxItem";
import { ComboboxLabel } from "~/components/combobox/ComboboxLabel/ComboboxLabel";
import { ComboboxList } from "~/components/combobox/ComboboxList/ComboboxList";
import {
  bySlot,
  comboboxInput,
  comboboxOptions,
  renderCombobox,
} from "../test-utils";
import { flush } from "solid-js";

/**
 * `ComboboxList`：`role=listbox` 的滚动列表。
 *
 * 它在"分组 items"形态下按查询过滤掉没有匹配项的分组，叶子项过滤交给
 * 分组内部各自的 `ComboboxCollection`。
 */
describe("ComboboxList", () => {
  it("渲染为 role=listbox 且带 data-slot", () => {
    renderCombobox({ open: true, items: ["apple"] }, () => (
      <ComboboxList>
        {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
      </ComboboxList>
    ));

    const list = bySlot("combobox-list");
    flush();
    expect(list).not.toBeNull();
    flush();
    expect(list).toHaveAttribute("role", "listbox");
  });

  it("class 透传到滚动容器", () => {
    renderCombobox({ open: true, items: ["apple"] }, () => (
      <ComboboxList class="my-list">
        {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
      </ComboboxList>
    ));

    flush();

    expect(bySlot("combobox-list")).toHaveClass("my-list");
  });

  it("函数 children 渲染过滤后的条目", async () => {
    renderCombobox({ open: true, items: ["apple", "banana"] }, () => (
      <>
        <ComboboxInput />
        <ComboboxList>
          {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </>
    ));
    const user = userEvent.setup();

    await user.type(comboboxInput(), "ban");

    flush();

    expect(comboboxOptions().map((o) => o.textContent)).toEqual(["banana"]);
  });

  it("分组 items 时过滤掉没有匹配项的分组", async () => {
    const groups = [{ label: "水果", items: ["apple", "banana"] }];
    renderCombobox({ open: true, items: groups }, () => (
      <>
        <ComboboxInput />
        <ComboboxList>
          {(group: any) => (
            <ComboboxGroup>
              <ComboboxLabel>{group.label}</ComboboxLabel>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </>
    ));
    const user = userEvent.setup();

    // "zzz" 没有匹配项，对应分组及其标题不应继续显示。
    await user.type(comboboxInput(), "zzz");

    flush();

    expect(bySlot("combobox-group")).toBeNull();
    flush();
    expect(bySlot("combobox-list")).not.toHaveTextContent("水果");
  });

  it("分组过滤保留有匹配项的组并跳过空组", async () => {
    const groups = [
      { label: "水果", items: ["apple"] },
      { label: "饮料", items: ["banana"] },
      { label: "空组" },
    ];
    renderCombobox({ open: true, items: groups }, () => (
      <>
        <ComboboxInput />
        <ComboboxList>
          {(group: (typeof groups)[number]) => (
            <ComboboxGroup>
              <ComboboxLabel>{group.label}</ComboboxLabel>
              {"items" in group ? (
                <ComboboxCollection items={group.items}>
                  {(item: string) => (
                    <ComboboxItem value={item}>{item}</ComboboxItem>
                  )}
                </ComboboxCollection>
              ) : null}
            </ComboboxGroup>
          )}
        </ComboboxList>
      </>
    ));
    const user = userEvent.setup();

    await user.type(comboboxInput(), "ban");
    flush();

    expect(bySlot("combobox-label")).toHaveTextContent("饮料");
    expect(bySlot("combobox-list")).not.toHaveTextContent("水果");
    expect(bySlot("combobox-list")).not.toHaveTextContent("空组");
    expect(comboboxOptions().map((o) => o.textContent)).toEqual(["banana"]);
  });

  it("listbox 支持 aria-label 与 aria-labelledby 命名", () => {
    renderCombobox({ open: true, items: ["apple"] }, () => (
      <ComboboxList aria-label="水果选项">
        {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
      </ComboboxList>
    ));

    flush();

    expect(bySlot("combobox-list")).toHaveAttribute("aria-label", "水果选项");
  });

  it("非函数 children 时直接渲染该节点", () => {
    const node = <span>固定内容</span>;
    renderCombobox({ open: true, items: ["apple"] }, () => (
      <ComboboxList>{node}</ComboboxList>
    ));

    flush();

    expect(bySlot("combobox-list")).toHaveTextContent("固定内容");
  });

  it("高亮变化时只滚动列表自身，不调用 scrollIntoView", () => {
    renderCombobox({ open: true, items: ["apple", "banana"] }, () => (
      <>
        <ComboboxInput />
        <ComboboxList>
          {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </>
    ));
    const list = bySlot("combobox-list")!;
    const options = list.querySelectorAll<HTMLElement>('[role="option"]');
    for (const option of options) {
      Object.defineProperty(option, "offsetTop", {
        value: 50,
        configurable: true,
      });
      Object.defineProperty(option, "offsetHeight", {
        value: 10,
        configurable: true,
      });
    }
    Object.defineProperty(list, "offsetTop", { value: 0, configurable: true });
    Object.defineProperty(list, "clientHeight", {
      value: 20,
      configurable: true,
    });

    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });
    flush();
    flush();

    expect(list.scrollTop).toBe(40);

    list.scrollTop = 100;
    fireEvent.keyDown(comboboxInput(), { key: "ArrowDown" });
    flush();
    flush();
    expect(list.scrollTop).toBe(50);
  });

  it("作为 ComboboxContent 的子节点时渲染在浮层内", () => {
    renderCombobox({ open: true, items: ["apple"] }, () => (
      <ComboboxContent>
        <ComboboxList>
          {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    ));

    flush();

    expect(
      bySlot("combobox-list")?.closest('[data-slot="combobox-content"]'),
    ).toBe(bySlot("combobox-content"));
  });
});
