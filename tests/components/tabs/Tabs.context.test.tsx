import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { Tabs } from "~/components/tabs/Tabs/Tabs";
import { TabsContent } from "~/components/tabs/TabsContent/TabsContent";
import { TabsList } from "~/components/tabs/TabsList/TabsList";
import { TabsTrigger } from "~/components/tabs/TabsTrigger/TabsTrigger";
import { useTabsContext } from "~/components/tabs/Tabs/Tabs.context";
import { useTabsListContext } from "~/components/tabs/TabsList/TabsList.context";
import { createSignal, flush } from "solid-js";

/**
 * 上下文约束:子组件脱离父组件渲染时必须抛出中文错误,
 * 帮助使用者快速定位误用(TESTING.md §5.3「上下文约束」)。
 */
describe("Tabs 上下文约束", () => {
  it("TabsTrigger 脱离 Tabs 渲染时抛出中文错误", () => {
    flush();
    expect(() => render(() => <TabsTrigger value="a">a</TabsTrigger>)).toThrow(
      "useTabsContext 必须用在 <Tabs> 内部",
    );
  });

  it("TabsContent 脱离 Tabs 渲染时抛出中文错误", () => {
    flush();
    expect(() => render(() => <TabsContent value="a">a</TabsContent>)).toThrow(
      "useTabsContext 必须用在 <Tabs> 内部",
    );
  });

  it("TabsList 脱离 Tabs 渲染时抛出中文错误", () => {
    flush();
    expect(() =>
      render(() => (
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
        </TabsList>
      )),
    ).toThrow("useTabsContext 必须用在 <Tabs> 内部");
  });

  it("TabsTrigger 脱离 TabsList 渲染时抛出中文错误", () => {
    flush();
    expect(() =>
      render(() => (
        <Tabs>
          <TabsTrigger value="a">a</TabsTrigger>
        </Tabs>
      )),
    ).toThrow("useTabsListContext 必须用在 <TabsList> 内部");
  });

  it("useTabsContext 在 Provider 之外返回时抛错", () => {
    flush();
    expect(() => render(() => <Probe />)).toThrow(
      "useTabsContext 必须用在 <Tabs> 内部",
    );
  });

  it("useTabsListContext 在 Provider 之外返回时抛错", () => {
    flush();
    expect(() => render(() => <ListProbe />)).toThrow(
      "useTabsListContext 必须用在 <TabsList> 内部",
    );
  });

  function Probe() {
    useTabsContext();
    return <div />;
  }

  function ListProbe() {
    useTabsListContext();
    return <div />;
  }
});

describe("Tabs - 触发项注册表", () => {
  it("运行时修改 trigger.value 后注册表同步更新", () => {
    function Probe() {
      const ctx = useTabsContext();
      return (
        <span data-testid="values">
          {ctx
            .getTriggers()
            .map((item) => item.value)
            .join(",")}
        </span>
      );
    }
    const [value, setValue] = createSignal("account");

    render(() => (
      <Tabs defaultValue="account">
        <TabsList>
          <TabsTrigger value={value()}>first</TabsTrigger>
          <TabsTrigger value="password">second</TabsTrigger>
        </TabsList>
        <Probe />
      </Tabs>
    ));
    flush();

    expect(document.querySelector('[data-testid="values"]')).toHaveTextContent(
      "account,password",
    );

    setValue("account-2");
    flush();

    expect(document.querySelector('[data-testid="values"]')).toHaveTextContent(
      "account-2,password",
    );
  });
});

describe("TabsContent 渲染语义", () => {
  it("未激活的 content 默认不挂载", () => {
    const { queryByText } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
          <TabsTrigger value="b">b</TabsTrigger>
        </TabsList>
        <TabsContent value="a">panel-a</TabsContent>
        <TabsContent value="b">panel-b</TabsContent>
      </Tabs>
    ));

    flush();

    expect(queryByText("panel-a")).toBeInTheDocument();
    flush();
    expect(queryByText("panel-b")).not.toBeInTheDocument();
  });

  it("forceMount 时挂载但隐藏（hidden + 内联 display:none）", () => {
    const { queryByText } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
          <TabsTrigger value="b">b</TabsTrigger>
        </TabsList>
        <TabsContent value="a">panel-a</TabsContent>
        <TabsContent value="b" forceMount>
          panel-b
        </TabsContent>
      </Tabs>
    ));

    const panelB = queryByText("panel-b");
    flush();
    expect(panelB).toBeInTheDocument();
    flush();
    expect(panelB).toHaveAttribute("hidden");
    // flex-1 的 display:flex 会覆盖 UA 的 [hidden]，必须显式 display:none
    flush();
    expect((panelB as HTMLElement).style.display).toBe("none");
  });

  it("forceMount 且已激活时正常显示", () => {
    const { getByText } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
        </TabsList>
        <TabsContent value="a" forceMount>
          panel-a
        </TabsContent>
      </Tabs>
    ));

    const panel = getByText("panel-a");
    flush();
    expect(panel).not.toHaveAttribute("hidden");
    flush();
    expect((panel as HTMLElement).style.display).not.toBe("none");
  });

  it("用户 style 在 forceMount 隐藏时被合并且不丢失", () => {
    const { getByText } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
          <TabsTrigger value="b">b</TabsTrigger>
        </TabsList>
        <TabsContent value="a">panel-a</TabsContent>
        <TabsContent value="b" forceMount style={{ color: "red" }}>
          panel-b
        </TabsContent>
      </Tabs>
    ));

    const panel = getByText("panel-b") as HTMLElement;
    flush();
    expect(panel.style.display).toBe("none");
    flush();
    expect(panel.style.color).toBe("red");
  });

  it("forceMount 未隐藏时保留用户 style 原样", () => {
    const { getByText } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
        </TabsList>
        <TabsContent value="a" forceMount style={{ color: "blue" }}>
          panel-a
        </TabsContent>
      </Tabs>
    ));

    const panel = getByText("panel-a") as HTMLElement;
    flush();
    expect(panel.style.color).toBe("blue");
    flush();
    expect(panel.style.display).not.toBe("none");
  });

  it("tabpanel 有 role / tabindex / aria-labelledby", () => {
    const { getByRole } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
        </TabsList>
        <TabsContent value="a">panel-a</TabsContent>
      </Tabs>
    ));

    const panel = getByRole("tabpanel");
    flush();
    expect(panel).toHaveAttribute("tabindex", "0");
    flush();
    expect(panel.getAttribute("aria-labelledby")).toBeTruthy();
  });
});
