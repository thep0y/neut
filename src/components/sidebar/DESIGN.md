# Sidebar 组件设计方案（SRP）

> 状态：**已实现**
> 参考：shadcn/ui 的 `Sidebar`（`SidebarProvider` + 组合式子组件 + cookie 记忆 + 快捷键）
> 关联代码：`src/components/sidebar/`

## 1. 背景与约束

- 组合式组件：`SidebarProvider` 提供状态，`Sidebar`/`SidebarMenu*` 等 20+ 子组件只负责 DOM/样式。
- 桌面端用 `open`（展开/收起），移动端用独立的 `openMobile`（抽屉式），两者语义不同。
- cookie 记忆折叠状态；`Ctrl/Cmd+B` 全局快捷键。
- 不引入任何第三方运行时。

## 2. SRP 分工

| 关注点 | 归属文件                                                                                                     | 职责                                                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| 状态源 | `SidebarProvider/SidebarProvider.tsx` + `.context.ts`                                                        | 受控/非受控 open、openMobile、state（expanded/collapsed）、toggleSidebar、cookie、快捷键 |
| 断点   | `SidebarProvider/useIsMobile.ts`                                                                             | `matchMedia` 监听，驱动移动端抽屉                                                        |
| 常量   | `SidebarProvider.consts.ts`                                                                                  | cookie 名/有效期、宽度、快捷键                                                           |
| 根渲染 | `Sidebar/Sidebar.tsx`                                                                                        | `data-state`/`data-side`/`data-variant`/`data-collapsible`、宽度 CSS 变量                |
| 子部件 | `SidebarHeader/Content/Footer`、`SidebarGroup*`、`SidebarMenu*`、`SidebarRail/Trigger/Inset/Input/Separator` | 纯渲染 + 少量交互（Rail/Trigger/MenuButton 的 tooltip）                                  |
| 样式   | `SidebarMenuButton.styles.ts` 等                                                                             | cva 变体与逻辑解耦                                                                       |

## 3. 状态模型

- `open`：`merged.open ?? _open()`；受控判定只看 `open` 是否存在（不看回调），
  否则 `defaultOpen + onOpenChange` 这种「通知但不接管」的用法会永远打不开。
- `openMobile` 始终是内部状态：移动端抽屉不对外受控。
- `state = open ? "expanded" : "collapsed"`，所有样式通过 `group-data-[state=...]` 派生。
- cookie 写入放在 `setOpen` 内（与 shadcn 一致），非受控/受控都记录用户偏好。

## 4. 关键决策

1. **`toggleSidebar` 按断点分流**：桌面切 `open`、移动切 `openMobile`；快捷键与 Rail 共用同一入口。
2. **快捷键用 `onSettled` 注册**：组件级一次性 setup，返回解绑函数，避免重复挂 window 监听。
3. **`SidebarRail`/`SidebarTrigger` 的用户 `onClick` 先执行**，`preventDefault()` 可阻止内部切换。
4. **`SidebarMenuButton` 的 tooltip 路径**：折叠态才显示，复用 Tooltip 组件；
   展开态用 `hidden` 把浮层藏起来（Tooltip 仍挂在 DOM 里，避免反复创建）。

## 5. 无障碍与样式钩子

- Provider 根输出 `--sidebar-width` / `--sidebar-width-icon` CSS 变量，Sidebar 读取。
- `SidebarRail`：`aria-label="Toggle Sidebar"`、`tabindex="-1"`（鼠标辅助路径，键盘走 Trigger）。
- `data-slot`：`sidebar`、`sidebar-rail`、`sidebar-trigger`、`sidebar-menu-button` 等，供测试与样式定位。

## 6. 测试

测试位于 `tests/components/sidebar/`：

- 受控/非受控开关、cookie 持久化、`Ctrl/Cmd+B` 快捷键；
- 移动端断点切换（`matchMedia` stub）与 openMobile；
- Rail/Trigger/MenuButton 的交互与用户 handler 共存；
- 集成用例：折叠联动、展开态 tooltip 浮层隐藏。
