# dev 示例浏览器审计

生成时间：2026-12-12T12:04:07.531Z
视口：1440×900，Chromium headless，单 worker，逐页加载后滚动一遍。

## 汇总

- 页面：59
- 无 console error：59/59
- 有 console error：0
- 有 console warning：0
- 单次长任务 ≥200ms：0
- 加载耗时 ≥2s：0

状态含义：✅ 无错误且无明显性能信号；⚠️ 有 warning 或长任务/CLS/LCP/加载耗时偏高；❌ 有 console error、未捕获异常或失败请求。

## 逐页结果

| 页面 | Load | Long tasks (n / max) | CLS | LCP | JS heap | Layout/样式重算 | 警告 | 错误 | 状态 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| [Date Picker](/) | 157ms | 1 / 132ms | 0.000 | 228ms | 5.3MB | 10 / 13 | 0 | 0 | ✅ |
| [Button](/button) | 72ms | 1 / 59ms | 0.000 | 120ms | 5.3MB | 8 / 10 | 0 | 0 | ✅ |
| [Carousel](/carousel) | 76ms | 1 / 62ms | 0.001 | 132ms | 5.4MB | 7 / 11 | 0 | 0 | ✅ |
| [Slider](/slider) | 77ms | 1 / 65ms | 0.000 | 132ms | 5.2MB | 9 / 11 | 0 | 0 | ✅ |
| [Switch](/switch) | 80ms | 1 / 64ms | 0.000 | 132ms | 4.9MB | 7 / 9 | 0 | 0 | ✅ |
| [Dialog](/dialog) | 76ms | 1 / 65ms | 0.000 | 132ms | 5.4MB | 9 / 14 | 0 | 0 | ✅ |
| [Drawer](/drawer) | 75ms | 1 / 62ms | 0.000 | 132ms | 5.5MB | 9 / 12 | 0 | 0 | ✅ |
| [Dropdown Menu](/dropdown-menu) | 85ms | 1 / 71ms | 0.000 | 148ms | 5.8MB | 18 / 21 | 0 | 0 | ✅ |
| [Alert Dialog](/alert-dialog) | 75ms | 1 / 62ms | 0.000 | 132ms | 5.0MB | 8 / 11 | 0 | 0 | ✅ |
| [Date Picker](/date-picker) | 76ms | 1 / 64ms | 0.000 | 132ms | 6.4MB | 12 / 15 | 0 | 0 | ✅ |
| [Data Table](/data-table) | 82ms | 1 / 69ms | 0.000 | 160ms | 6.5MB | 4 / 6 | 0 | 0 | ✅ |
| [Calendar](/calendar) | 80ms | 1 / 66ms | 0.000 | 160ms | 8.5MB | 21 / 24 | 0 | 0 | ✅ |
| [Bubble](/bubble) | 77ms | 1 / 63ms | 0.000 | 128ms | 5.9MB | 11 / 13 | 0 | 0 | ✅ |
| [Marker](/marker) | 76ms | 1 / 63ms | 0.000 | 132ms | 5.5MB | 10 / 59 | 0 | 0 | ✅ |
| [Message](/message) | 77ms | 1 / 65ms | 0.000 | 144ms | 6.0MB | 10 / 35 | 0 | 0 | ✅ |
| [Message Scroller](/message-scroller) | 111ms | 1 / 65ms | 0.025 | 1100ms | 8.5MB | 171 / 258 | 0 | 0 | ✅ |
| [Attachment](/attachment) | 72ms | 1 / 60ms | 0.000 | 132ms | 6.1MB | 10 / 60 | 0 | 0 | ✅ |
| [Combobox](/combobox) | 76ms | 1 / 63ms | 0.000 | 136ms | 6.0MB | 11 / 14 | 0 | 0 | ✅ |
| [Select](/select) | 78ms | 1 / 66ms | 0.000 | 148ms | 5.6MB | 14 / 17 | 0 | 0 | ✅ |
| [Context Menu](/context-menu) | 78ms | 1 / 66ms | 0.000 | 132ms | 5.7MB | 13 / 16 | 0 | 0 | ✅ |
| [Popover](/popover) | 74ms | 1 / 63ms | 0.000 | 132ms | 5.2MB | 7 / 10 | 0 | 0 | ✅ |
| [Number Input](/number-input) | 75ms | 1 / 64ms | 0.000 | 128ms | 5.7MB | 8 / 10 | 0 | 0 | ✅ |
| [Radio Group](/radio-group) | 73ms | 1 / 60ms | 0.000 | 132ms | 6.2MB | 10 / 13 | 0 | 0 | ✅ |
| [Resizable](/resizable) | 75ms | 1 / 63ms | 0.000 | 148ms | 5.9MB | 10 / 13 | 0 | 0 | ✅ |
| [Sheet](/sheet) | 71ms | 1 / 60ms | 0.000 | 132ms | 5.0MB | 6 / 10 | 0 | 0 | ✅ |
| [Hover Card](/hover-card) | 86ms | 1 / 71ms | 0.000 | 148ms | 5.3MB | 7 / 11 | 0 | 0 | ✅ |
| [Questionnaire](/questionnaire) | 77ms | 1 / 66ms | 0.000 | 172ms | 8.6MB | 16 / 27 | 0 | 0 | ✅ |
| [Tooltip](/tooltip) | 79ms | 1 / 66ms | 0.000 | 140ms | 5.9MB | 11 / 14 | 0 | 0 | ✅ |
| [Toggle](/toggle) | 74ms | 1 / 61ms | 0.000 | 132ms | 5.0MB | 9 / 12 | 0 | 0 | ✅ |
| [Toggle Group](/toggle-group) | 75ms | 1 / 63ms | 0.000 | 132ms | 5.4MB | 12 / 15 | 0 | 0 | ✅ |
| [Empty](/empty) | 74ms | 1 / 62ms | 0.000 | 128ms | 5.7MB | 9 / 12 | 0 | 0 | ✅ |
| [Toast](/toast) | 78ms | 1 / 63ms | 0.000 | 132ms | 5.4MB | 9 / 11 | 0 | 0 | ✅ |
| [Table](/table) | 77ms | 1 / 66ms | 0.000 | 136ms | 6.1MB | 10 / 12 | 0 | 0 | ✅ |
| [Time Picker](/time-picker) | 75ms | 1 / 62ms | 0.000 | 132ms | 5.6MB | 9 / 12 | 0 | 0 | ✅ |
| [Accordion](/accordion) | 72ms | 1 / 60ms | 0.000 | 124ms | 5.2MB | 21 / 26 | 0 | 0 | ✅ |
| [Alert](/alert) | 70ms | 1 / 59ms | 0.000 | 120ms | 4.8MB | 6 / 8 | 0 | 0 | ✅ |
| [Aspect Ratio](/aspect-ratio) | 74ms | 1 / 62ms | 0.000 | 132ms | 4.6MB | 5 / 8 | 0 | 0 | ✅ |
| [Avatar](/avatar) | 72ms | 1 / 58ms | 0.000 | 132ms | 4.9MB | 7 / 9 | 0 | 0 | ✅ |
| [Badge](/badge) | 72ms | 1 / 61ms | 0.000 | 120ms | 4.9MB | 5 / 7 | 0 | 0 | ✅ |
| [Breadcrumb](/breadcrumb) | 75ms | 1 / 63ms | 0.000 | 128ms | 5.0MB | 5 / 7 | 0 | 0 | ✅ |
| [Button Group](/button-group) | 72ms | 1 / 61ms | 0.000 | 136ms | 5.1MB | 6 / 10 | 0 | 0 | ✅ |
| [Card](/card) | 72ms | 1 / 61ms | 0.000 | 136ms | 5.1MB | 6 / 11 | 0 | 0 | ✅ |
| [Checkbox](/checkbox) | 69ms | 1 / 58ms | 0.000 | 116ms | 5.0MB | 6 / 8 | 0 | 0 | ✅ |
| [Collapsible](/collapsible) | 74ms | 1 / 61ms | 0.000 | 136ms | 4.9MB | 5 / 9 | 0 | 0 | ✅ |
| [Field](/field) | 76ms | 1 / 64ms | 0.000 | 128ms | 5.3MB | 6 / 12 | 0 | 0 | ✅ |
| [Input](/input) | 72ms | 1 / 60ms | 0.000 | 124ms | 4.9MB | 6 / 8 | 0 | 0 | ✅ |
| [Input Group](/input-group) | 76ms | 1 / 65ms | 0.000 | 132ms | 5.2MB | 6 / 9 | 0 | 0 | ✅ |
| [Item](/item) | 75ms | 1 / 63ms | 0.000 | 136ms | 5.0MB | 5 / 8 | 0 | 0 | ✅ |
| [Kbd](/kbd) | 75ms | 1 / 63ms | 0.000 | 132ms | 4.6MB | 5 / 8 | 0 | 0 | ✅ |
| [Label](/label) | 72ms | 1 / 61ms | 0.000 | 124ms | 5.0MB | 5 / 7 | 0 | 0 | ✅ |
| [Pagination](/pagination) | 74ms | 1 / 62ms | 0.000 | 124ms | 5.1MB | 5 / 7 | 0 | 0 | ✅ |
| [Progress](/progress) | 70ms | 1 / 58ms | 0.000 | 136ms | 5.2MB | 6 / 10 | 0 | 0 | ✅ |
| [Scroll Area](/scroll-area) | 73ms | 1 / 61ms | 0.000 | 132ms | 5.1MB | 9 / 12 | 0 | 0 | ✅ |
| [Separator](/separator) | 71ms | 1 / 59ms | 0.000 | 120ms | 4.7MB | 5 / 7 | 0 | 0 | ✅ |
| [Sidebar](/sidebar) | 72ms | 1 / 61ms | 0.000 | 124ms | 4.9MB | 4 / 6 | 0 | 0 | ✅ |
| [Skeleton](/skeleton) | 72ms | 1 / 60ms | 0.000 | 124ms | 4.7MB | 5 / 17 | 0 | 0 | ✅ |
| [Spinner](/spinner) | 73ms | 1 / 61ms | 0.000 | 124ms | 4.8MB | 6 / 22 | 0 | 0 | ✅ |
| [Tabs](/tabs) | 74ms | 1 / 61ms | 0.000 | 128ms | 5.0MB | 5 / 8 | 0 | 0 | ✅ |
| [Textarea](/textarea) | 81ms | 1 / 68ms | 0.000 | 148ms | 4.7MB | 5 / 9 | 0 | 0 | ✅ |

## 明细

本次没有 console warning/error、未捕获异常或失败请求。

> 原始数据：<code>test-results/example-audit.json</code>（本地生成，不提交）。
> 用 <code>bun run test:e2e:strict</code> 把 console error / 未捕获异常 / 失败请求作为失败。
