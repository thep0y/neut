import { fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "~/components/sidebar/Sidebar/Sidebar";
import { SidebarContent } from "~/components/sidebar/SidebarContent/SidebarContent";
import { SidebarProvider } from "~/components/sidebar/SidebarProvider/SidebarProvider";
import { useSidebar } from "~/components/sidebar/SidebarProvider";
import { flush } from "solid-js";

function stubMobileMatchMedia() {
  const media = {
    matches: true,
    media: "(max-width: 767px)",
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  } as unknown as MediaQueryList;

  vi.stubGlobal("matchMedia", () => media);
}

function OpenButton() {
  const { setOpenMobile } = useSidebar();
  return (
    <button
      type="button"
      data-testid="open-mobile"
      onClick={() => setOpenMobile(true)}
    >
      open
    </button>
  );
}

function MobileSidebar(props: {
  side?: "left" | "right";
  collapsible?: "offcanvas" | "icon" | "none";
}) {
  return (
    <SidebarProvider>
      <OpenButton />
      <Sidebar
        {...(props.side === undefined ? {} : { side: props.side })}
        collapsible={props.collapsible ?? "offcanvas"}
      >
        <SidebarContent>
          <span data-testid="sidebar-child">导航内容</span>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Sidebar - 移动端 Sheet", () => {
  it("移动端默认不渲染桌面侧边栏，也不挂载 Sheet", () => {
    stubMobileMatchMedia();
    render(() => <MobileSidebar />);

    flush();

    expect(document.querySelector('[data-slot="sidebar"]')).toBeNull();
    flush();
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull();
  });

  it("打开 openMobile 后渲染 Sheet，并复用 children", () => {
    stubMobileMatchMedia();
    render(() => <MobileSidebar />);

    fireEvent.click(document.querySelector('[data-testid="open-mobile"]')!);
    flush();

    const sheet = document.querySelector(
      '[data-slot="sheet-content"]',
    ) as HTMLElement;
    flush();
    expect(sheet).not.toBeNull();
    flush();
    expect(sheet).toHaveAttribute("data-mobile", "true");
    flush();
    expect(sheet).toHaveAttribute("data-sidebar", "sidebar");
    flush();
    expect(sheet).toHaveAttribute("data-side", "left");
    flush();
    expect(
      sheet.querySelector('[data-testid="sidebar-child"]'),
    ).toHaveTextContent("导航内容");
  });

  it("side=right 时 Sheet 跟随右侧", () => {
    stubMobileMatchMedia();
    render(() => <MobileSidebar side="right" />);

    fireEvent.click(document.querySelector('[data-testid="open-mobile"]')!);
    flush();

    const sheet = document.querySelector(
      '[data-slot="sheet-content"]',
    ) as HTMLElement;
    flush();
    expect(sheet).toHaveAttribute("data-side", "right");
  });

  it("collapsible=none 在移动端仍退化为普通容器", () => {
    stubMobileMatchMedia();
    render(() => <MobileSidebar collapsible="none" />);

    const shell = document.querySelector(
      '[data-slot="sidebar"]',
    ) as HTMLElement;
    flush();
    expect(shell).not.toBeNull();
    flush();
    expect(shell).toHaveTextContent("导航内容");
    flush();
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull();
  });

  it("离开移动端断点后 openMobile 自动复位，回到移动端不会自动弹出 Sheet", () => {
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    let matches = true;
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        get matches() {
          return matches;
        },
        media: "(max-width: 767px)",
        addEventListener: (
          _event: string,
          callback: (event: MediaQueryListEvent) => void,
        ) => {
          listener = callback;
        },
        removeEventListener: () => {},
      })),
    );
    render(() => <MobileSidebar />);
    flush();
    fireEvent.click(document.querySelector('[data-testid="open-mobile"]')!);
    flush();
    expect(
      document.querySelector('[data-slot="sheet-content"]'),
    ).not.toBeNull();

    matches = false;
    listener?.({ matches: false } as MediaQueryListEvent);
    flush();
    matches = true;
    listener?.({ matches: true } as MediaQueryListEvent);
    flush();

    expect(document.querySelector('[data-slot="sheet-content"]')).toBeNull();
  });
});
