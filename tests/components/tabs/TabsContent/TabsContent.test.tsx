import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { flush } from "solid-js";
import { Tabs } from "~/components/tabs/Tabs/Tabs";
import { TabsList } from "~/components/tabs/TabsList/TabsList";
import { TabsTrigger } from "~/components/tabs/TabsTrigger/TabsTrigger";
import { TabsContent } from "~/components/tabs/TabsContent/TabsContent";

describe("TabsContent - 内容渲染", () => {
  it("激活面板渲染 children，非激活面板不渲染", () => {
    const { getByText, queryByText } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">panel-a</TabsContent>
        <TabsContent value="b">panel-b</TabsContent>
      </Tabs>
    ));
    flush();

    expect(getByText("panel-a")).toBeInTheDocument();
    expect(queryByText("panel-b")).not.toBeInTheDocument();
  });

  it("forceMount 的非激活面板保留 children 但 hidden", () => {
    const { getByText } = render(() => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">panel-a</TabsContent>
        <TabsContent value="b" forceMount>
          panel-b
        </TabsContent>
      </Tabs>
    ));
    flush();

    const panel = getByText("panel-b");
    expect(panel).toBeInTheDocument();
    expect(panel.closest('[role="tabpanel"]')).toHaveAttribute("hidden");
  });
});
