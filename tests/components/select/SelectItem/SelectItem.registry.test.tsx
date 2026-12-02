import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { useSelectContext } from "~/components/select/Select/Select.context";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";

/**
 * 选项注册表：同 value 重新登记时应就地更新叶子（不替换 store 容器），
 * 只有 value 变化才注销旧项。
 */
let captured: ReturnType<typeof useSelectContext> | undefined;
function Probe() {
  captured = useSelectContext("Probe");
  return null;
}

const items = () => captured!.items;
const values = () => items().map((item) => item.value);

function renderItem(node: () => unknown) {
  render(() => (
    <Select defaultOpen>
      <Probe />
      <SelectContent>{node() as never}</SelectContent>
    </Select>
  ));
  flush();
}

describe("SelectItem - 注册表就地更新", () => {
  it("value 变化时注销旧项并登记新项", () => {
    const [value, setValue] = createSignal("apple");
    renderItem(() => (
      <SelectItem value={value()}>
        {value() === "apple" ? "苹果" : "香蕉"}
      </SelectItem>
    ));

    expect(values()).toEqual(["apple"]);

    setValue("banana");
    flush();

    expect(values()).toEqual(["banana"]);
  });

  it("disabled 变化就地更新叶子，不替换选项对象", () => {
    const [disabled, setDisabled] = createSignal(false);
    renderItem(() => (
      <SelectItem value="apple" disabled={disabled()}>
        苹果
      </SelectItem>
    ));

    const before = items()[0]!;
    expect(before.disabled).toBe(false);

    setDisabled(true);
    flush();

    const after = items()[0]!;
    expect(after.disabled).toBe(true);
    expect(after).toBe(before);
  });

  it("注销不存在的 value 不改变注册表", () => {
    renderItem(() => <SelectItem value="apple">苹果</SelectItem>);

    captured!.unregisterItem("missing");
    flush();

    expect(values()).toEqual(["apple"]);
  });
});
