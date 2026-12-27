import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { flush } from "solid-js";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";
import { SelectTrigger } from "~/components/select/SelectTrigger/SelectTrigger";
import { SelectValue } from "~/components/select/SelectValue/SelectValue";

const items = [
  { value: "apple", label: "苹果" },
  { value: "banana", label: "香蕉" },
];

const options = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

function renderSelect() {
  return render(() => (
    <Select defaultValue="apple" items={items}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">苹果</SelectItem>
        <SelectItem value="banana">香蕉</SelectItem>
      </SelectContent>
    </Select>
  ));
}

describe("SelectContent - 关闭态生命周期", () => {
  it("没有 items 时关闭态保留选项注册，以便解析已选 label", () => {
    render(() => (
      <Select defaultOpen>
        <SelectTrigger>
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">苹果</SelectItem>
          <SelectItem value="banana">香蕉</SelectItem>
        </SelectContent>
      </Select>
    ));
    flush();
    expect(options()).toHaveLength(2);

    fireEvent.click(document.querySelector<HTMLElement>('[role="combobox"]')!);
    flush();

    expect(options()).toHaveLength(2);
  });

  it("传 items 时关闭态不挂载选项，值标签仍可读，开合后重新挂载", () => {
    renderSelect();
    flush();

    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
    expect(trigger).toHaveTextContent("苹果");
    expect(options()).toHaveLength(0);

    fireEvent.click(trigger);
    flush();
    expect(options()).toHaveLength(2);

    fireEvent.click(trigger);
    flush();
    expect(options()).toHaveLength(0);
    expect(trigger).toHaveTextContent("苹果");
  });
});
