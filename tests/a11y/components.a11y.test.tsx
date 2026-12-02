import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/accordion";
import { Alert, AlertDescription, AlertTitle } from "~/components/alert";
import { Avatar } from "~/components/avatar";
import { Badge } from "~/components/badge";
import { Button } from "~/components/button";
import { Card, CardContent, CardTitle } from "~/components/card";
import { Checkbox } from "~/components/checkbox";
import { Input } from "~/components/input";
import { Label } from "~/components/label";
import { Progress } from "~/components/progress";
import { Switch } from "~/components/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/alert-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/dropdown-menu";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "~/components/pagination";
import { RadioGroup, RadioGroupItem } from "~/components/radio-group";
import { ScrollArea } from "~/components/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/select";
import { Separator } from "~/components/separator";
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
} from "~/components/slider";
import { Textarea } from "~/components/textarea";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "~/components/carousel";
import { Calendar } from "~/components/calendar";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
} from "~/components/context-menu";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "~/components/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "~/components/sheet";
import { Toaster, toast } from "~/components/toast";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "~/components/combobox";
import { TimePicker } from "~/components/time-picker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/tabs";
import { axeViolations, expectNoAxeViolations } from "~tests/utils/axe";

/**
 * 组件级可访问性冒烟（axe-core + jsdom）。
 *
 * 只覆盖「结构/语义」规则（见 tests/utils/axe.ts 的 jsdom 说明）：
 * 角色、可访问名称、ARIA 属性组合、列表/表单结构等。布局相关的规则
 *（对比度、target size）在 jsdom 里没有意义，已关闭。
 *
 * 新增组件时把代表性用法加进来；修任何 a11y 问题都应在这里留一条用例。
 */
async function renderAndAudit(component: () => never): Promise<void> {
  const view = render(component);
  flush();
  await expectNoAxeViolations(view.container);
}

describe("可访问性冒烟 - 基础组件", () => {
  it("Button", async () => {
    await renderAndAudit(() => (<Button>保存</Button>) as never);
  });

  it("Badge", async () => {
    await renderAndAudit(() => (<Badge>新</Badge>) as never);
  });

  it("Card + Alert", async () => {
    await renderAndAudit(
      () =>
        (
          <>
            <Card>
              <CardTitle>标题</CardTitle>
              <CardContent>内容</CardContent>
            </Card>
            <Alert>
              <AlertTitle>提示</AlertTitle>
              <AlertDescription>描述</AlertDescription>
            </Alert>
          </>
        ) as never,
    );
  });

  it("Input + Label", async () => {
    await renderAndAudit(
      () =>
        (
          <>
            <Label for="name">名称</Label>
            <Input id="name" />
          </>
        ) as never,
    );
  });

  it("Checkbox + Switch", async () => {
    await renderAndAudit(
      () =>
        (
          <>
            <Checkbox aria-label="同意条款" />
            <Switch aria-label="启用通知" />
          </>
        ) as never,
    );
  });

  it("Progress", async () => {
    await renderAndAudit(
      () => (<Progress value={40} aria-label="进度" />) as never,
    );
  });

  it("Avatar", async () => {
    await renderAndAudit(() => (<Avatar aria-label="用户头像" />) as never);
  });

  it("Tabs", async () => {
    await renderAndAudit(
      () =>
        (
          <Tabs defaultValue="a">
            <TabsList>
              <TabsTrigger value="a">一</TabsTrigger>
              <TabsTrigger value="b">二</TabsTrigger>
            </TabsList>
            <TabsContent value="a">内容一</TabsContent>
            <TabsContent value="b">内容二</TabsContent>
          </Tabs>
        ) as never,
    );
  });

  it("Accordion", async () => {
    await renderAndAudit(
      () =>
        (
          <Accordion>
            <AccordionItem value="a">
              <AccordionTrigger>标题</AccordionTrigger>
              <AccordionContent>内容</AccordionContent>
            </AccordionItem>
          </Accordion>
        ) as never,
    );
  });

  it("反向用例：axe 真的会报违规", async () => {
    const view = render(() => <div role="progressbar" />);
    flush();
    const violations = await axeViolations(view.container);
    expect(violations.length).toBeGreaterThan(0);
  });
});

describe("可访问性冒烟 - 弹层与表单控件", () => {
  it("Dialog（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <Dialog defaultOpen>
            <DialogContent>
              <DialogTitle>标题</DialogTitle>
              <DialogDescription>描述</DialogDescription>
            </DialogContent>
          </Dialog>
        ) as never,
    );
  });

  it("AlertDialog（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <AlertDialog defaultOpen>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>确认删除？</AlertDialogTitle>
                <AlertDialogDescription>
                  该操作不可撤销。
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>取消</AlertDialogCancel>
                <AlertDialogAction>删除</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) as never,
    );
  });

  it("DropdownMenu（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <DropdownMenu defaultOpen>
            <DropdownMenuTrigger>菜单</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>复制</DropdownMenuItem>
              <DropdownMenuItem>粘贴</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) as never,
    );
  });

  it("Select（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <Select defaultValue="a" defaultOpen>
            <SelectTrigger>
              <SelectValue placeholder="选择" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="a">A</SelectItem>
              <SelectItem value="b">B</SelectItem>
            </SelectContent>
          </Select>
        ) as never,
    );
  });

  it("RadioGroup + Slider + Textarea", async () => {
    await renderAndAudit(
      () =>
        (
          <>
            <RadioGroup defaultValue="a" aria-label="选项">
              <RadioGroupItem value="a" aria-label="选项 A" />
              <RadioGroupItem value="b" aria-label="选项 B" />
            </RadioGroup>
            <Slider defaultValue={30} aria-label="音量">
              <SliderControl>
                <SliderTrack />
                <SliderThumb index={0} aria-label="音量" />
              </SliderControl>
            </Slider>
            <Textarea aria-label="备注" />
          </>
        ) as never,
    );
  });

  it("Breadcrumb + Pagination + Separator", async () => {
    await renderAndAudit(
      () =>
        (
          <>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">首页</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>当前页</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious href="#" />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink href="#" isActive>
                    1
                  </PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext href="#" />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
            <Separator />
          </>
        ) as never,
    );
  });

  it("ScrollArea", async () => {
    await renderAndAudit(
      () =>
        (
          <ScrollArea aria-label="列表">
            <div>内容</div>
          </ScrollArea>
        ) as never,
    );
  });
});

describe("可访问性冒烟 - 复杂组件", () => {
  it("ContextMenu（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <ContextMenu defaultOpen>
            <ContextMenuContent>
              <ContextMenuItem>复制</ContextMenuItem>
              <ContextMenuItem>粘贴</ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ) as never,
    );
  });

  it("Sheet（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <Sheet defaultOpen>
            <SheetContent>
              <SheetTitle>过滤器</SheetTitle>
              <SheetDescription>选择筛选项</SheetDescription>
            </SheetContent>
          </Sheet>
        ) as never,
    );
  });

  it("Drawer（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <Drawer defaultOpen>
            <DrawerContent>
              <DrawerTitle>设置</DrawerTitle>
              <DrawerDescription>调整偏好</DrawerDescription>
            </DrawerContent>
          </Drawer>
        ) as never,
    );
  });

  it("Carousel", async () => {
    await renderAndAudit(
      () =>
        (
          <Carousel>
            <CarouselContent>
              <CarouselItem>第一页</CarouselItem>
              <CarouselItem>第二页</CarouselItem>
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
            <CarouselDots />
          </Carousel>
        ) as never,
    );
  });

  it("Calendar", async () => {
    await renderAndAudit(
      () => (<Calendar defaultSelected={new Date(2026, 10, 30)} />) as never,
    );
  });
});

describe("可访问性冒烟 - 组合式组件", () => {
  it("Combobox（打开态）", async () => {
    await renderAndAudit(
      () =>
        (
          <Combobox items={["React", "Solid"]} defaultOpen>
            <ComboboxInput placeholder="选择框架" showClear>
              <ComboboxTrigger />
            </ComboboxInput>
            <ComboboxContent>
              <ComboboxEmpty>没有匹配项</ComboboxEmpty>
              <ComboboxList>
                {(item) => <ComboboxItem value={item}>{item}</ComboboxItem>}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        ) as never,
    );
  });

  it("TimePicker", async () => {
    await renderAndAudit(
      () =>
        (
          <TimePicker
            defaultValue={new Date(2026, 10, 30, 9, 30)}
            hourCycle={24}
            minuteStep={5}
            placeholder="选择时间"
          />
        ) as never,
    );
  });

  it("Toast", async () => {
    render(() => <Toaster />);
    toast("保存成功");
    flush();
    await expectNoAxeViolations(document.body);
  });
});
