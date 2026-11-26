import { omit, createMemo } from "solid-js";
import type { TabsListProps } from "./TabsList.types";
import { clsx, mergeDefaults } from "~/utils";
import { tabsListVariants } from "./TabsList.styles";
import { useTabsContext } from "../Tabs/Tabs.context";
import { useTabsKeyboard } from "../Tabs/useTabsKeyboard";
import { callEventHandler } from "~/utils";
import { TabsListContext } from "./TabsList.context";

export const TabsList = (props: TabsListProps) => {
  const merged = mergeDefaults(
    { variant: "secondary", activateOnFocus: false } as const,
    props,
  );
  const others = createMemo(() => ({
    ...omit(
      merged,
      "variant",
      "class",
      "activateOnFocus",
      "onKeyDown",
      "children",
    ),
  }));

  const ctx = useTabsContext();
  const { handleKeyDown } = useTabsKeyboard(ctx);
  const listContext = {
    get activateOnFocus() {
      return merged.activateOnFocus;
    },
  };

  return (
    <TabsListContext value={listContext}>
      <div
        role="tablist"
        data-slot="tabs-list"
        data-variant={merged.variant}
        aria-orientation={
          ctx.orientation() === "vertical" ? "vertical" : undefined
        }
        class={[
          clsx(tabsListVariants({ variant: merged.variant }), merged.class),
        ]}
        {...others()}
        onKeyDown={(e) => {
          // 与 ToggleGroup / 菜单项保持一致:先跑用户处理器,
          // 用户 preventDefault 表示"我自己处理",此时不再接管方向键。
          callEventHandler(merged.onKeyDown, e);
          if (!e.defaultPrevented) handleKeyDown(e);
        }}
      >
        {merged.children}
      </div>
    </TabsListContext>
  );
};
