import { omit, createMemo } from "solid-js";
import type { TabsProps } from "./Tabs.types";
import { clsx, mergeDefaults } from "~/utils";
import { TabsProvider } from "./Tabs.context";

export const Tabs = (props: TabsProps) => {
  const merged = mergeDefaults(
    {
      orientation: "horizontal",
      loop: true,
      dir: "ltr",
    } as const,
    props,
  );
  const others = createMemo(() => ({
    ...omit(
      merged,
      "defaultValue",
      "value",
      "onValueChange",
      "orientation",
      "loop",
      "dir",
      "class",
      "children",
    ),
  }));

  const isVertical = () => merged.orientation === "vertical";

  return (
    <div
      data-slot="tabs"
      data-orientation={merged.orientation}
      // 现有样式依赖 group-data-vertical/tabs 与 group-data-horizontal/tabs,
      // 需要根元素上的 data-vertical / data-horizontal 属性才能生效
      data-vertical={isVertical() ? "" : null}
      data-horizontal={isVertical() ? null : ""}
      dir={merged.dir}
      class={[
        clsx(
          "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col",
          merged.class,
        ),
      ]}
      {...others()}
    >
      <TabsProvider
        defaultValue={merged.defaultValue}
        value={merged.value}
        onValueChange={merged.onValueChange}
        orientation={merged.orientation}
        dir={merged.dir}
        loop={merged.loop}
      >
        {merged.children}
      </TabsProvider>
    </div>
  );
};
