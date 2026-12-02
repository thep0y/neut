import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { TableHead } from "~/components/table/TableHead/TableHead";
import { flush } from "solid-js";

/** TableHead：`data-slot="table-head"` 的 th。 */
describe("TableHead", () => {
  it("渲染并带 data-slot", () => {
    const { container } = render(() => (
      <table>
        <TableHead>内容</TableHead>
      </table>
    ));
    const element = container.querySelector('[data-slot="table-head"]');

    flush();

    expect(element?.tagName).toBe("TH");
    flush();
    expect(element?.textContent).toBe("内容");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <table>
        <TableHead class={["my-class", { "is-on": true }]} />
      </table>
    ));
    const element = container.querySelector('[data-slot="table-head"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性", () => {
    const { container } = render(() => (
      <table>
        <TableHead id="x" colspan={2} data-custom="1" />
      </table>
    ));
    const element = container.querySelector('[data-slot="table-head"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("data-custom")).toBe("1");
    flush();
    expect(element?.getAttribute("colspan")).toBe("2");
  });
});
