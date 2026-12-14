# dev 示例浏览器审计

生成时间：2026-12-14T06:20:28.170Z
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
| [Date Picker](/) | 95ms | 1 / 81ms | 0.000 | 160ms | 5.4MB | 12 / 15 | 0 | 0 | ✅ |
| [Button](/button) | 77ms | 1 / 64ms | 0.000 | 136ms | 5.4MB | 8 / 10 | 0 | 0 | ✅ |
| [Carousel](/carousel) | 78ms | 1 / 63ms | 0.000 | 136ms | 5.5MB | 7 / 10 | 0 | 0 | ✅ |
| [Slider](/slider) | 72ms | 1 / 58ms | 0.000 | 116ms | 5.3MB | 9 / 10 | 0 | 0 | ✅ |
| [Switch](/switch) | 74ms | 1 / 63ms | 0.000 | 128ms | 5.2MB | 7 / 9 | 0 | 0 | ✅ |
| [Dialog](/dialog) | 76ms | 1 / 66ms | 0.000 | 124ms | 5.4MB | 9 / 14 | 0 | 0 | ✅ |
| [Drawer](/drawer) | 70ms | 1 / 58ms | 0.000 | 116ms | 5.6MB | 9 / 10 | 0 | 0 | ✅ |
| [Dropdown Menu](/dropdown-menu) | 79ms | 1 / 66ms | 0.000 | 132ms | 5.9MB | 18 / 20 | 0 | 0 | ✅ |
| [Alert Dialog](/alert-dialog) | 73ms | 1 / 58ms | 0.000 | 128ms | 5.0MB | 8 / 9 | 0 | 0 | ✅ |
| [Date Picker](/date-picker) | 73ms | 1 / 62ms | 0.000 | 120ms | 5.4MB | 12 / 15 | 0 | 0 | ✅ |
| [Data Table](/data-table) | 74ms | 1 / 62ms | 0.000 | 144ms | 6.7MB | 4 / 6 | 0 | 0 | ✅ |
| [Calendar](/calendar) | 74ms | 1 / 64ms | 0.000 | 140ms | 8.7MB | 21 / 24 | 0 | 0 | ✅ |
| [Bubble](/bubble) | 65ms | 1 / 54ms | 0.000 | 112ms | 5.9MB | 11 / 13 | 0 | 0 | ✅ |
| [Marker](/marker) | 75ms | 1 / 62ms | 0.000 | 120ms | 5.5MB | 10 / 53 | 0 | 0 | ✅ |
| [Message](/message) | 72ms | 1 / 61ms | 0.000 | 128ms | 6.1MB | 10 / 27 | 0 | 0 | ✅ |
| [Message Scroller](/message-scroller) | 91ms | 1 / 57ms | 0.000 | 1088ms | 8.1MB | 170 / 246 | 0 | 0 | ✅ |
| [Attachment](/attachment) | 72ms | 1 / 60ms | 0.000 | 116ms | 6.1MB | 10 / 53 | 0 | 0 | ✅ |
| [Combobox](/combobox) | 74ms | 1 / 62ms | 0.000 | 132ms | 6.1MB | 11 / 13 | 0 | 0 | ✅ |
| [Select](/select) | 75ms | 1 / 62ms | 0.000 | 132ms | 5.7MB | 15 / 17 | 0 | 0 | ✅ |
| [Context Menu](/context-menu) | 79ms | 1 / 66ms | 0.000 | 132ms | 5.7MB | 13 / 15 | 0 | 0 | ✅ |
| [Popover](/popover) | 72ms | 1 / 60ms | 0.000 | 116ms | 5.2MB | 7 / 8 | 0 | 0 | ✅ |
| [Number Input](/number-input) | 74ms | 1 / 63ms | 0.000 | 124ms | 5.8MB | 8 / 10 | 0 | 0 | ✅ |
| [Radio Group](/radio-group) | 74ms | 1 / 62ms | 0.000 | 132ms | 6.2MB | 10 / 12 | 0 | 0 | ✅ |
| [Resizable](/resizable) | 82ms | 1 / 70ms | 0.000 | 140ms | 6.1MB | 11 / 13 | 0 | 0 | ✅ |
| [Sheet](/sheet) | 72ms | 1 / 62ms | 0.000 | 120ms | 5.0MB | 6 / 8 | 0 | 0 | ✅ |
| [Hover Card](/hover-card) | 69ms | 1 / 57ms | 0.000 | 128ms | 5.4MB | 7 / 9 | 0 | 0 | ✅ |
| [Questionnaire](/questionnaire) | 69ms | 1 / 58ms | 0.000 | 140ms | 9.3MB | 17 / 27 | 0 | 0 | ✅ |
| [Tooltip](/tooltip) | 70ms | 1 / 60ms | 0.000 | 120ms | 6.1MB | 11 / 13 | 0 | 0 | ✅ |
| [Toggle](/toggle) | 77ms | 1 / 65ms | 0.000 | 132ms | 5.2MB | 9 / 11 | 0 | 0 | ✅ |
| [Toggle Group](/toggle-group) | 75ms | 1 / 63ms | 0.000 | 132ms | 5.5MB | 12 / 15 | 0 | 0 | ✅ |
| [Empty](/empty) | 86ms | 1 / 77ms | 0.000 | 148ms | 5.8MB | 8 / 11 | 0 | 0 | ✅ |
| [Toast](/toast) | 76ms | 1 / 65ms | 0.000 | 128ms | 5.5MB | 9 / 11 | 0 | 0 | ✅ |
| [Table](/table) | 85ms | 1 / 71ms | 0.000 | 140ms | 6.2MB | 10 / 12 | 0 | 0 | ✅ |
| [Time Picker](/time-picker) | 76ms | 1 / 63ms | 0.000 | 132ms | 5.6MB | 9 / 11 | 0 | 0 | ✅ |
| [Accordion](/accordion) | 82ms | 1 / 66ms | 0.000 | 136ms | 5.2MB | 18 / 23 | 0 | 0 | ✅ |
| [Alert](/alert) | 68ms | 1 / 58ms | 0.000 | 120ms | 4.9MB | 6 / 8 | 0 | 0 | ✅ |
| [Aspect Ratio](/aspect-ratio) | 70ms | 1 / 56ms | 0.000 | 120ms | 4.8MB | 5 / 7 | 0 | 0 | ✅ |
| [Avatar](/avatar) | 73ms | 1 / 61ms | 0.000 | 120ms | 5.0MB | 6 / 7 | 0 | 0 | ✅ |
| [Badge](/badge) | 83ms | 1 / 66ms | 0.000 | 132ms | 5.0MB | 5 / 7 | 0 | 0 | ✅ |
| [Breadcrumb](/breadcrumb) | 77ms | 1 / 64ms | 0.000 | 120ms | 5.0MB | 5 / 6 | 0 | 0 | ✅ |
| [Button Group](/button-group) | 66ms | 1 / 56ms | 0.000 | 120ms | 5.2MB | 6 / 8 | 0 | 0 | ✅ |
| [Card](/card) | 72ms | 1 / 60ms | 0.000 | 116ms | 5.1MB | 6 / 11 | 0 | 0 | ✅ |
| [Checkbox](/checkbox) | 70ms | 1 / 58ms | 0.000 | 120ms | 5.1MB | 6 / 8 | 0 | 0 | ✅ |
| [Collapsible](/collapsible) | 71ms | 1 / 59ms | 0.000 | 128ms | 4.9MB | 5 / 6 | 0 | 0 | ✅ |
| [Field](/field) | 73ms | 1 / 62ms | 0.000 | 120ms | 5.4MB | 6 / 10 | 0 | 0 | ✅ |
| [Input](/input) | 68ms | 1 / 57ms | 0.000 | 116ms | 5.0MB | 6 / 8 | 0 | 0 | ✅ |
| [Input Group](/input-group) | 75ms | 1 / 62ms | 0.000 | 148ms | 5.3MB | 6 / 8 | 0 | 0 | ✅ |
| [Item](/item) | 70ms | 1 / 60ms | 0.000 | 120ms | 5.0MB | 4 / 6 | 0 | 0 | ✅ |
| [Kbd](/kbd) | 75ms | 1 / 62ms | 0.000 | 136ms | 4.8MB | 5 / 7 | 0 | 0 | ✅ |
| [Label](/label) | 71ms | 1 / 60ms | 0.000 | 116ms | 5.1MB | 5 / 7 | 0 | 0 | ✅ |
| [Pagination](/pagination) | 73ms | 1 / 62ms | 0.000 | 116ms | 5.2MB | 5 / 6 | 0 | 0 | ✅ |
| [Progress](/progress) | 81ms | 1 / 66ms | 0.000 | 132ms | 4.9MB | 6 / 8 | 0 | 0 | ✅ |
| [Scroll Area](/scroll-area) | 74ms | 1 / 60ms | 0.000 | 128ms | 5.0MB | 9 / 11 | 0 | 0 | ✅ |
| [Separator](/separator) | 72ms | 1 / 60ms | 0.000 | 120ms | 4.8MB | 5 / 6 | 0 | 0 | ✅ |
| [Sidebar](/sidebar) | 71ms | 1 / 58ms | 0.000 | 128ms | 5.0MB | 4 / 6 | 0 | 0 | ✅ |
| [Skeleton](/skeleton) | 73ms | 1 / 63ms | 0.000 | 128ms | 4.8MB | 4 / 15 | 0 | 0 | ✅ |
| [Spinner](/spinner) | 68ms | 1 / 58ms | 0.000 | 116ms | 4.9MB | 6 / 19 | 0 | 0 | ✅ |
| [Tabs](/tabs) | 76ms | 1 / 64ms | 0.000 | 120ms | 5.1MB | 5 / 6 | 0 | 0 | ✅ |
| [Textarea](/textarea) | 69ms | 1 / 58ms | 0.000 | 116ms | 4.8MB | 5 / 7 | 0 | 0 | ✅ |

## 明细

本次没有 console warning/error、未捕获异常或失败请求。

> 原始数据：<code>test-results/example-audit.json</code>（本地生成，不提交）。
> 用 <code>bun run test:e2e:strict</code> 把 console error / 未捕获异常 / 失败请求作为失败。
