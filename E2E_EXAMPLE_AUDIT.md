# dev 示例浏览器审计

生成时间：2026-12-12T06:50:36.740Z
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
| [Date Picker](/) | 130ms | 1 / 108ms | 0.000 | 204ms | 5.3MB | 10 / 13 | 0 | 0 | ✅ |
| [Button](/button) | 67ms | 1 / 56ms | 0.000 | 120ms | 5.3MB | 8 / 11 | 0 | 0 | ✅ |
| [Carousel](/carousel) | 76ms | 1 / 65ms | 0.001 | 140ms | 5.4MB | 7 / 12 | 0 | 0 | ✅ |
| [Slider](/slider) | 70ms | 1 / 58ms | 0.000 | 124ms | 5.1MB | 9 / 12 | 0 | 0 | ✅ |
| [Switch](/switch) | 78ms | 1 / 64ms | 0.000 | 128ms | 4.9MB | 7 / 9 | 0 | 0 | ✅ |
| [Dialog](/dialog) | 76ms | 1 / 64ms | 0.000 | 128ms | 5.4MB | 9 / 13 | 0 | 0 | ✅ |
| [Drawer](/drawer) | 73ms | 1 / 61ms | 0.000 | 132ms | 5.6MB | 9 / 11 | 0 | 0 | ✅ |
| [Dropdown Menu](/dropdown-menu) | 101ms | 1 / 86ms | 0.000 | 164ms | 5.7MB | 18 / 22 | 0 | 0 | ✅ |
| [Alert Dialog](/alert-dialog) | 78ms | 1 / 64ms | 0.000 | 132ms | 5.1MB | 8 / 10 | 0 | 0 | ✅ |
| [Date Picker](/date-picker) | 84ms | 1 / 71ms | 0.000 | 148ms | 5.3MB | 11 / 14 | 0 | 0 | ✅ |
| [Data Table](/data-table) | 80ms | 1 / 66ms | 0.000 | 164ms | 6.5MB | 4 / 6 | 0 | 0 | ✅ |
| [Calendar](/calendar) | 91ms | 1 / 77ms | 0.000 | 176ms | 12.0MB | 35 / 45 | 0 | 0 | ✅ |
| [Bubble](/bubble) | 76ms | 1 / 62ms | 0.000 | 132ms | 5.9MB | 11 / 13 | 0 | 0 | ✅ |
| [Marker](/marker) | 89ms | 1 / 74ms | 0.000 | 152ms | 5.5MB | 10 / 60 | 0 | 0 | ✅ |
| [Message](/message) | 82ms | 1 / 69ms | 0.000 | 152ms | 6.0MB | 11 / 31 | 0 | 0 | ✅ |
| [Message Scroller](/message-scroller) | 112ms | 1 / 66ms | 0.025 | 1136ms | 7.9MB | 171 / 257 | 0 | 0 | ✅ |
| [Attachment](/attachment) | 81ms | 1 / 68ms | 0.000 | 144ms | 6.1MB | 11 / 60 | 0 | 0 | ✅ |
| [Combobox](/combobox) | 83ms | 1 / 68ms | 0.000 | 144ms | 5.9MB | 11 / 13 | 0 | 0 | ✅ |
| [Select](/select) | 81ms | 1 / 69ms | 0.000 | 140ms | 5.4MB | 15 / 18 | 0 | 0 | ✅ |
| [Context Menu](/context-menu) | 86ms | 1 / 72ms | 0.000 | 144ms | 5.7MB | 13 / 15 | 0 | 0 | ✅ |
| [Popover](/popover) | 84ms | 1 / 71ms | 0.000 | 148ms | 5.2MB | 7 / 10 | 0 | 0 | ✅ |
| [Number Input](/number-input) | 77ms | 1 / 66ms | 0.000 | 132ms | 5.7MB | 8 / 11 | 0 | 0 | ✅ |
| [Radio Group](/radio-group) | 88ms | 1 / 73ms | 0.000 | 148ms | 6.1MB | 10 / 12 | 0 | 0 | ✅ |
| [Resizable](/resizable) | 80ms | 1 / 67ms | 0.000 | 144ms | 5.9MB | 11 / 14 | 0 | 0 | ✅ |
| [Sheet](/sheet) | 84ms | 1 / 71ms | 0.000 | 152ms | 4.9MB | 6 / 10 | 0 | 0 | ✅ |
| [Hover Card](/hover-card) | 95ms | 1 / 79ms | 0.000 | 160ms | 5.3MB | 7 / 9 | 0 | 0 | ✅ |
| [Questionnaire](/questionnaire) | 82ms | 1 / 67ms | 0.004 | 168ms | 8.1MB | 17 / 29 | 0 | 0 | ✅ |
| [Tooltip](/tooltip) | 79ms | 1 / 66ms | 0.000 | 144ms | 6.1MB | 11 / 14 | 0 | 0 | ✅ |
| [Toggle](/toggle) | 95ms | 1 / 79ms | 0.000 | 156ms | 5.2MB | 9 / 12 | 0 | 0 | ✅ |
| [Toggle Group](/toggle-group) | 85ms | 1 / 72ms | 0.000 | 144ms | 5.4MB | 12 / 14 | 0 | 0 | ✅ |
| [Empty](/empty) | 86ms | 1 / 72ms | 0.000 | 144ms | 5.8MB | 10 / 11 | 0 | 0 | ✅ |
| [Toast](/toast) | 86ms | 1 / 71ms | 0.000 | 144ms | 5.4MB | 9 / 11 | 0 | 0 | ✅ |
| [Table](/table) | 83ms | 1 / 71ms | 0.000 | 148ms | 6.1MB | 10 / 14 | 0 | 0 | ✅ |
| [Time Picker](/time-picker) | 79ms | 1 / 66ms | 0.000 | 140ms | 5.6MB | 9 / 12 | 0 | 0 | ✅ |
| [Accordion](/accordion) | 80ms | 1 / 67ms | 0.000 | 148ms | 5.2MB | 23 / 30 | 0 | 0 | ✅ |
| [Alert](/alert) | 77ms | 1 / 64ms | 0.000 | 128ms | 4.9MB | 6 / 8 | 0 | 0 | ✅ |
| [Aspect Ratio](/aspect-ratio) | 71ms | 1 / 59ms | 0.000 | 128ms | 4.6MB | 5 / 7 | 0 | 0 | ✅ |
| [Avatar](/avatar) | 68ms | 1 / 57ms | 0.000 | 120ms | 4.9MB | 7 / 9 | 0 | 0 | ✅ |
| [Badge](/badge) | 82ms | 1 / 69ms | 0.000 | 140ms | 5.0MB | 5 / 8 | 0 | 0 | ✅ |
| [Breadcrumb](/breadcrumb) | 79ms | 1 / 67ms | 0.000 | 136ms | 5.0MB | 5 / 7 | 0 | 0 | ✅ |
| [Button Group](/button-group) | 79ms | 1 / 66ms | 0.000 | 140ms | 5.1MB | 6 / 9 | 0 | 0 | ✅ |
| [Card](/card) | 80ms | 1 / 66ms | 0.000 | 148ms | 5.1MB | 6 / 13 | 0 | 0 | ✅ |
| [Checkbox](/checkbox) | 82ms | 1 / 69ms | 0.000 | 148ms | 4.9MB | 6 / 10 | 0 | 0 | ✅ |
| [Collapsible](/collapsible) | 79ms | 1 / 65ms | 0.000 | 144ms | 4.8MB | 5 / 7 | 0 | 0 | ✅ |
| [Field](/field) | 83ms | 1 / 68ms | 0.000 | 148ms | 5.4MB | 6 / 13 | 0 | 0 | ✅ |
| [Input](/input) | 81ms | 1 / 65ms | 0.000 | 132ms | 5.0MB | 6 / 8 | 0 | 0 | ✅ |
| [Input Group](/input-group) | 82ms | 1 / 70ms | 0.000 | 144ms | 5.2MB | 6 / 8 | 0 | 0 | ✅ |
| [Item](/item) | 71ms | 1 / 58ms | 0.000 | 132ms | 5.1MB | 5 / 8 | 0 | 0 | ✅ |
| [Kbd](/kbd) | 80ms | 1 / 66ms | 0.000 | 136ms | 4.7MB | 5 / 7 | 0 | 0 | ✅ |
| [Label](/label) | 84ms | 1 / 72ms | 0.000 | 144ms | 5.0MB | 5 / 8 | 0 | 0 | ✅ |
| [Pagination](/pagination) | 81ms | 1 / 66ms | 0.000 | 144ms | 5.1MB | 5 / 8 | 0 | 0 | ✅ |
| [Progress](/progress) | 81ms | 1 / 67ms | 0.000 | 136ms | 4.8MB | 6 / 8 | 0 | 0 | ✅ |
| [Scroll Area](/scroll-area) | 81ms | 1 / 65ms | 0.000 | 136ms | 5.2MB | 9 / 11 | 0 | 0 | ✅ |
| [Separator](/separator) | 77ms | 1 / 63ms | 0.000 | 128ms | 4.7MB | 5 / 7 | 0 | 0 | ✅ |
| [Sidebar](/sidebar) | 80ms | 1 / 67ms | 0.000 | 132ms | 4.9MB | 4 / 6 | 0 | 0 | ✅ |
| [Skeleton](/skeleton) | 78ms | 1 / 65ms | 0.000 | 136ms | 4.7MB | 5 / 19 | 0 | 0 | ✅ |
| [Spinner](/spinner) | 80ms | 1 / 66ms | 0.000 | 132ms | 4.8MB | 6 / 23 | 0 | 0 | ✅ |
| [Tabs](/tabs) | 89ms | 1 / 75ms | 0.000 | 144ms | 5.0MB | 5 / 7 | 0 | 0 | ✅ |
| [Textarea](/textarea) | 77ms | 1 / 65ms | 0.000 | 148ms | 4.7MB | 4 / 7 | 0 | 0 | ✅ |

## 明细

本次没有 console warning/error、未捕获异常或失败请求。

> 原始数据：<code>test-results/example-audit.json</code>（本地生成，不提交）。
> 用 <code>bun run test:e2e:strict</code> 把 console error / 未捕获异常 / 失败请求作为失败。
