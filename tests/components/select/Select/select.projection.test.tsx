import { render } from "@solidjs/testing-library";
import { createEffect } from "solid-js";
import { describe, expect, it } from "vitest";
import { Select } from "~/components/select/Select/Select";
import { SelectContent } from "~/components/select/SelectContent/SelectContent";
import { SelectItem } from "~/components/select/SelectItem/SelectItem";
import { useSelectContext } from "~/components/select/Select/Select.context";

function setupProbe() {
  const runs = { a: 0, b: 0, c: 0 };
  function Probe() {
    const ctx = useSelectContext("Probe");
    createEffect(
      () => ctx.isActive("a"),
      () => {
        runs.a++;
      },
    );
    createEffect(
      () => ctx.isActive("b"),
      () => {
        runs.b++;
      },
    );
    createEffect(
      () => ctx.isActive("c"),
      () => {
        runs.c++;
      },
    );
    return null;
  }
  const view = render(() => (
    <Select defaultOpen>
      <Probe />
      <SelectContent>
        <SelectItem value="a">A</SelectItem>
        <SelectItem value="b">B</SelectItem>
        <SelectItem value="c">C</SelectItem>
      </SelectContent>
    </Select>
  ));
  return { ...view, runs };
}

describe("Select 高亮标记投影", () => {
  it("高亮变化只通知对应选项的叶子，不触发全部选项", async () => {
    const { runs } = setupProbe();
    await Promise.resolve();
    await Promise.resolve();

    // 首次挂载：注册后投影补上叶子，三个值各经历 undefined → false 一次。
    expect(runs).toEqual({ a: 2, b: 2, c: 2 });

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    await Promise.resolve();

    // 只有 a 从 false 变 true；b/c 的叶子没有变化。
    expect(runs).toEqual({ a: 3, b: 2, c: 2 });

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    await Promise.resolve();

    // a 由 true 变 false、b 由 false 变 true；c 仍不受影响。
    expect(runs).toEqual({ a: 4, b: 3, c: 2 });
  });
});
