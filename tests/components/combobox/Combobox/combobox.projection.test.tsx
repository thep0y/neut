import { render } from "@solidjs/testing-library";
import { createEffect } from "solid-js";
import { describe, expect, it } from "vitest";
import { Combobox } from "~/components/combobox/Combobox/Combobox";
import { useComboboxContext } from "~/components/combobox/Combobox/Combobox.context";
import { ComboboxContent } from "~/components/combobox/ComboboxContent/ComboboxContent";
import { ComboboxInput } from "~/components/combobox/ComboboxInput/ComboboxInput";
import { ComboboxItem } from "~/components/combobox/ComboboxItem/ComboboxItem";
import { ComboboxList } from "~/components/combobox/ComboboxList/ComboboxList";

function setupProbe() {
  const runs = { a: 0, b: 0, c: 0 };
  function Probe() {
    const ctx = useComboboxContext("Probe");
    createEffect(
      () => ctx.isItemActive("a"),
      () => {
        runs.a++;
      },
    );
    createEffect(
      () => ctx.isItemActive("b"),
      () => {
        runs.b++;
      },
    );
    createEffect(
      () => ctx.isItemActive("c"),
      () => {
        runs.c++;
      },
    );
    return null;
  }
  const view = render(() => (
    <Combobox defaultOpen items={["a", "b", "c"]} autoHighlight={false}>
      <Probe />
      <ComboboxInput aria-label="选择" />
      <ComboboxContent>
        <ComboboxList>
          {(item: string) => <ComboboxItem value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ));
  return { ...view, runs };
}

describe("Combobox 高亮标记投影", () => {
  it("高亮变化只通知对应项，不触发整个列表", async () => {
    const { runs } = setupProbe();
    await Promise.resolve();
    await Promise.resolve();

    const baseline = { ...runs };
    const input = document.querySelector(
      'input[role="combobox"]',
    ) as HTMLInputElement;

    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    await Promise.resolve();
    expect(runs).toEqual({ ...baseline, a: baseline.a + 1 });

    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    await Promise.resolve();
    expect(runs).toEqual({
      a: baseline.a + 2,
      b: baseline.b + 1,
      c: baseline.c,
    });
  });
});
