import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { MessageGroup } from "~/components/message/MessageGroup/MessageGroup";
import { flush } from "solid-js";

function groupOf(container: HTMLElement): HTMLElement {
  return container.querySelector('[data-slot="message-group"]') as HTMLElement;
}

/** MessageGroup：堆叠同一发送者的连续消息。 */
describe("MessageGroup", () => {
  it("渲染 div 并带 data-slot 与纵向堆叠类名", () => {
    const { container } = render(() => <MessageGroup />);
    const element = groupOf(container);

    flush();

    expect(element.tagName).toBe("DIV");
    flush();
    expect(element.getAttribute("data-slot")).toBe("message-group");
    flush();
    expect(element.classList.contains("flex-col")).toBe(true);
    flush();
    expect(element.classList.contains("gap-2")).toBe(true);
  });

  it("合并 class 与 classList", () => {
    const { container } = render(() => (
      <MessageGroup class={["my-thread", { "is-dense": true }]} />
    ));
    const element = groupOf(container);

    flush();

    expect(element.classList.contains("my-thread")).toBe(true);
    flush();
    expect(element.classList.contains("is-dense")).toBe(true);
  });

  it("透传其余属性、角色与 children", () => {
    const { container, getAllByTestId } = render(() => (
      <MessageGroup role="log" aria-live="polite" aria-label="对话">
        <span data-testid="message" />
        <span data-testid="message" />
      </MessageGroup>
    ));
    const element = groupOf(container);

    flush();

    expect(element.getAttribute("role")).toBe("log");
    flush();
    expect(element.getAttribute("aria-live")).toBe("polite");
    flush();
    expect(element.getAttribute("aria-label")).toBe("对话");
    flush();
    expect(getAllByTestId("message")).toHaveLength(2);
  });
});
