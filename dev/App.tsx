import { For, Loading } from "solid-js";
import {
  createRouter,
  useLocation,
  type RouteSectionProps,
} from "@solidjs/router";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  Skeleton,
} from "~/index";
import { useSidebar } from "~/components/sidebar/SidebarProvider";
import { routes, sidebarRoutes } from "./routes";

function Brand() {
  return (
    <div class="flex items-center gap-2 px-2">
      <div class="flex size-6 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
        N
      </div>
      <span class="text-sm font-semibold">neut/ui</span>
    </div>
  );
}

function Navigation(props: { onNavigate?: () => void }) {
  const location = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Components</SidebarGroupLabel>
      <SidebarMenu>
        <For each={sidebarRoutes}>
          {(route) => (
            <SidebarMenuItem>
              <SidebarMenuButton
                component="a"
                href={route.path}
                isActive={location.pathname === route.path}
                onClick={() => {
                  setOpenMobile(false);
                  props.onNavigate?.();
                }}
              >
                {route.title}
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </For>
      </SidebarMenu>
    </SidebarGroup>
  );
}

/**
 * 路由页面是 `lazy()` 加载的。首次进入或切换页面时，模块下载/编译期间
 * 页面子树是 pending 的：没有 `<Loading>` 边界时，渲染写入会被 hold 住，
 * 而屏幕上什么反馈都没有（Solid 2 dev 会报 SILENT_HOLD）。
 * 这里给内容槽加一个骨架屏边界，让等待可见；`on` 用路由路径，
 * 切换页面时重新展示骨架，而不是一直保留上一页。
 */
function PageFallback() {
  return (
    <div
      data-slot="page-fallback"
      class="flex flex-col gap-3"
      aria-busy="true"
      aria-live="polite"
    >
      <Skeleton class="h-7 w-48" />
      <Skeleton class="h-4 w-80" />
      <Skeleton class="mt-4 h-40 w-full" />
    </div>
  );
}

function AppLayout(props: RouteSectionProps) {
  const location = useLocation();

  return (
    <SidebarProvider>
      <Sidebar
        collapsible="offcanvas"
        class="border-r"
        role="navigation"
        aria-label="Components"
      >
        <SidebarHeader>
          <Brand />
        </SidebarHeader>
        <SidebarContent>
          <Navigation />
        </SidebarContent>
      </Sidebar>

      <SidebarInset>
        <header class="sticky top-0 z-20 flex min-h-12 items-center gap-2 border-b bg-background/95 px-4 pt-safe backdrop-blur md:hidden">
          <SidebarTrigger aria-label="Toggle navigation" />
          <span class="text-sm font-semibold">neut/ui</span>
        </header>
        <div class="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 lg:px-12">
          <Loading fallback={<PageFallback />} on={location.pathname}>
            {props.children}
          </Loading>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

// Solid Router 2：路由树在模块级 createRouter 中定义，返回的 Router 作为 provider。
const Router = createRouter({
  routes: routes.map(({ path, component }) => ({ path, component })),
});

const App = () => {
  return <Router>{(props) => <AppLayout {...props} />}</Router>;
};

export default App;
