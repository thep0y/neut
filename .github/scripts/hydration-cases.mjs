import { createComponent, createSignal } from "solid-js";

/**
 * hydration 冒烟用例：同一棵组件树分别在 server/client 条件进程里构建，
 * 渲染 HTML 后由客户端 hydrate。这里刻意只使用 SSR 与客户端输出一致的组件，
 * 覆盖文本、属性、受控 input、事件委托、嵌套组件与关闭态浮层。
 */
export function createCases(ui) {
  return [
    {
      name: "Button",
      render: () => createComponent(ui.Button, { children: "点我" }),
    },
    {
      name: "Input",
      render: () =>
        createComponent(ui.Input, {
          placeholder: "搜索",
          value: "abc",
          "aria-label": "搜索",
        }),
    },
    {
      name: "Checkbox",
      render: () =>
        createComponent(ui.Checkbox, {
          defaultChecked: true,
          children: "同意",
        }),
    },
    {
      name: "Card",
      render: () =>
        createComponent(ui.Card, {
          children: () => [
            createComponent(ui.CardHeader, {
              children: () =>
                createComponent(ui.CardTitle, { children: "标题" }),
            }),
            createComponent(ui.CardContent, { children: "内容" }),
          ],
        }),
    },
    {
      name: "Accordion",
      render: () =>
        createComponent(ui.Accordion, {
          children: () =>
            createComponent(ui.AccordionItem, {
              value: "a",
              children: () => [
                createComponent(ui.AccordionTrigger, { children: "标题" }),
                createComponent(ui.AccordionContent, { children: "内容" }),
              ],
            }),
        }),
      interact: async (root) => {
        root.querySelector('[data-slot="accordion-trigger"]')?.click();
        await new Promise((resolve) => setTimeout(resolve, 20));
        return (
          root
            .querySelector('[data-slot="accordion-trigger"]')
            ?.getAttribute("aria-expanded") === "true"
        );
      },
    },
    {
      name: "Tabs",
      render: () =>
        createComponent(ui.Tabs, {
          defaultValue: "a",
          children: () => [
            createComponent(ui.TabsList, {
              children: () => [
                createComponent(ui.TabsTrigger, {
                  value: "a",
                  children: "第一页",
                }),
                createComponent(ui.TabsTrigger, {
                  value: "b",
                  children: "第二页",
                }),
              ],
            }),
            createComponent(ui.TabsContent, { value: "a", children: "内容 A" }),
            createComponent(ui.TabsContent, { value: "b", children: "内容 B" }),
          ],
        }),
      interact: async (root) => {
        root.querySelectorAll('[data-slot="tabs-trigger"]')[1]?.click();
        await new Promise((resolve) => setTimeout(resolve, 20));
        return (
          root
            .querySelectorAll('[data-slot="tabs-trigger"]')[1]
            ?.getAttribute("aria-selected") === "true"
        );
      },
    },
    {
      name: "Table",
      render: () =>
        createComponent(ui.Table, {
          children: () =>
            createComponent(ui.TableHeader, {
              children: () =>
                createComponent(ui.TableRow, {
                  children: () => [
                    createComponent(ui.TableHead, { children: "姓名" }),
                    createComponent(ui.TableHead, { children: "年龄" }),
                  ],
                }),
            }),
        }),
    },
    {
      name: "DialogClosed",
      render: () =>
        createComponent(ui.Dialog, {
          children: () => [
            createComponent(ui.DialogTrigger, { children: "打开" }),
            createComponent(ui.DialogContent, { children: "内容" }),
          ],
        }),
      // hydrate 后点击 trigger：验证事件委托与 Portal 内容仍能创建。
      interact: async (root) => {
        root.querySelector('[data-slot="dialog-trigger"]')?.click();
        await new Promise((resolve) => setTimeout(resolve, 5));
        return !!document.querySelector('[data-slot="dialog-content"]');
      },
    },
    {
      name: "PopoverClosed",
      render: () =>
        createComponent(ui.Popover, {
          children: () => [
            createComponent(ui.PopoverTrigger, { children: "打开" }),
            createComponent(ui.PopoverContent, { children: "内容" }),
          ],
        }),
      interact: async (root) => {
        root.querySelector('[data-slot="popover-trigger"]')?.click();
        await new Promise((resolve) => setTimeout(resolve, 5));
        return !!document.querySelector('[data-slot="popover-content"]');
      },
    },
    {
      name: "SidebarProvider",
      render: () =>
        createComponent(ui.SidebarProvider, {
          children: "侧边栏内容",
        }),
    },
    {
      name: "DrawerClosed",
      render: () =>
        createComponent(ui.Drawer, {
          children: () => [
            createComponent(ui.DrawerTrigger, { children: "打开" }),
            createComponent(ui.DrawerContent, { children: "内容" }),
          ],
        }),
      interact: async (root) => {
        root.querySelector('[data-slot="drawer-trigger"]')?.click();
        await new Promise((resolve) => setTimeout(resolve, 5));
        return !!document.querySelector('[data-slot="drawer-content"]');
      },
    },
    {
      name: "SwitchToggle",
      render: () =>
        createComponent(ui.Switch, {
          "aria-label": "开关",
          children: "开关",
        }),
      interact: async (root) => {
        const control = root.querySelector('[role="switch"]');
        const before = control?.getAttribute("aria-checked");
        control?.click();
        await new Promise((resolve) => setTimeout(resolve, 20));
        const after = control?.getAttribute("aria-checked");
        return before === "false" && after === "true";
      },
    },
    {
      name: "SelectClosed",
      render: () =>
        createComponent(ui.Select, {
          defaultValue: "apple",
          children: () => [
            createComponent(ui.SelectTrigger, {
              children: createComponent(ui.SelectValue, {}),
            }),
            createComponent(ui.SelectContent, {
              children: () =>
                createComponent(ui.SelectItem, {
                  value: "apple",
                  children: "苹果",
                }),
            }),
          ],
        }),
    },
    {
      name: "CalendarKeyboard",
      render: () =>
        createComponent(ui.Calendar, {
          defaultMonth: new Date(2024, 4, 15),
          selected: new Date(2024, 4, 15),
          locale: "en-US",
        }),
      interact: async (root) => {
        const day = root.querySelector('[data-date="2024-05-15"]');
        day?.focus();
        day?.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "ArrowRight",
            bubbles: true,
            cancelable: true,
          }),
        );
        await new Promise((resolve) => setTimeout(resolve, 20));
        return (
          document.activeElement?.getAttribute("data-date") === "2024-05-16"
        );
      },
    },
    {
      name: "SelectOpen",
      render: () =>
        createComponent(ui.Select, {
          defaultOpen: true,
          defaultValue: "apple",
          children: () => [
            createComponent(ui.SelectTrigger, {
              children: createComponent(ui.SelectValue, {}),
            }),
            createComponent(ui.SelectContent, {
              children: () => [
                createComponent(ui.SelectItem, {
                  value: "apple",
                  children: "苹果",
                }),
                createComponent(ui.SelectItem, {
                  value: "banana",
                  children: "香蕉",
                }),
              ],
            }),
          ],
        }),
      interact: async (root) => {
        document.querySelector('[data-value="banana"]')?.click();
        await new Promise((resolve) => setTimeout(resolve, 20));
        return root.textContent?.includes("香蕉") === true;
      },
    },
    {
      name: "ComboboxOpen",
      render: () =>
        createComponent(ui.Combobox, {
          defaultOpen: true,
          items: ["apple", "banana"],
          children: () => [
            createComponent(ui.ComboboxInput, { "aria-label": "选择" }),
            createComponent(ui.ComboboxContent, {
              children: () =>
                createComponent(ui.ComboboxList, {
                  children: (item) =>
                    createComponent(ui.ComboboxItem, {
                      value: item,
                      children: String(item),
                    }),
                }),
            }),
          ],
        }),
      interact: async (root) => {
        const option = [...document.querySelectorAll('[role="option"]')].find(
          (el) => el.textContent?.trim() === "banana",
        );
        option?.click();
        await new Promise((resolve) => setTimeout(resolve, 20));
        return root.querySelector("input")?.value === "banana";
      },
    },
    {
      name: "Counter",
      render: () => {
        const [count, setCount] = createSignal(0);
        return createComponent(ui.Button, {
          onClick: () => setCount((value) => value + 1),
          children: () => `计数 ${count()}`,
        });
      },
    },
  ];
}
