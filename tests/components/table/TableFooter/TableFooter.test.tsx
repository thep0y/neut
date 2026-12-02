import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { TableFooter } from "~/components/table/TableFooter/TableFooter";
import { flush } from "solid-js";

/** TableFooter：`data-slot="table-footer"` 的 tfoot。 */
describe("TableFooter", () => {
  it("渲染并带 data-slot", () => {
    const { container } = render(() => (
      <table>
        <TableFooter>内容</TableFooter>
      </table>
    ));
    const element = container.querySelector('[data-slot="table-footer"]');

    flush();

    expect(element?.tagName).toBe("TFOOT");
    flush();
    expect(element?.textContent).toBe("内容");
  });

  it("合并外部 class 与 classList", () => {
    const { container } = render(() => (
      <table>
        <TableFooter class={["my-class", { "is-on": true }]} />
      </table>
    ));
    const element = container.querySelector('[data-slot="table-footer"]');

    flush();

    expect(element?.className).toContain("my-class");
    flush();
    expect(element?.className).toContain("is-on");
  });

  it("透传其余属性", () => {
    const { container } = render(() => (
      <table>
        <TableFooter id="x" data-custom="1" />
      </table>
    ));
    const element = container.querySelector('[data-slot="table-footer"]');

    flush();

    expect(element?.id).toBe("x");
    flush();
    expect(element?.getAttribute("data-custom")).toBe("1");
  });
});
