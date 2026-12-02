# dev 示例浏览器审计

生成时间：2026-12-02T05:14:50.386Z  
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
| [Date Picker](/) | 135ms | 1 / 98ms | 0.000 | 200ms | 5.3MB | 11 / 14 | 0 | 0 | ✅ |
| [Button](/button) | 75ms | 1 / 60ms | 0.000 | 144ms | 5.5MB | 7 / 10 | 0 | 0 | ✅ |
| [Carousel](/carousel) | 83ms | 1 / 60ms | 0.001 | 140ms | 5.6MB | 7 / 11 | 0 | 0 | ✅ |
| [Slider](/slider) | 83ms | 1 / 60ms | 0.000 | 132ms | 5.3MB | 9 / 11 | 0 | 0 | ✅ |
| [Switch](/switch) | 80ms | 1 / 59ms | 0.000 | 148ms | 5.1MB | 6 / 9 | 0 | 0 | ✅ |
| [Dialog](/dialog) | 80ms | 1 / 58ms | 0.000 | 144ms | 5.5MB | 8 / 15 | 0 | 0 | ✅ |
| [Drawer](/drawer) | 88ms | 1 / 56ms | 0.000 | 128ms | 5.7MB | 9 / 10 | 0 | 0 | ✅ |
| [Dropdown Menu](/dropdown-menu) | 85ms | 1 / 64ms | 0.000 | 152ms | 6.0MB | 17 / 19 | 0 | 0 | ✅ |
| [Alert Dialog](/alert-dialog) | 77ms | 1 / 58ms | 0.000 | 148ms | 5.2MB | 7 / 10 | 0 | 0 | ✅ |
| [Date Picker](/date-picker) | 84ms | 1 / 64ms | 0.000 | 136ms | 5.5MB | 11 / 14 | 0 | 0 | ✅ |
| [Data Table](/data-table) | 82ms | 1 / 59ms | 0.000 | 172ms | 6.3MB | 6 / 8 | 0 | 0 | ✅ |
| [Calendar](/calendar) | 82ms | 1 / 61ms | 0.000 | 144ms | 15.7MB | 79 / 131 | 0 | 0 | ✅ |
| [Bubble](/bubble) | 78ms | 1 / 58ms | 0.000 | 120ms | 6.1MB | 11 / 12 | 0 | 0 | ✅ |
| [Marker](/marker) | 77ms | 1 / 59ms | 0.000 | 148ms | 5.6MB | 9 / 56 | 0 | 0 | ✅ |
| [Message](/message) | 81ms | 1 / 62ms | 0.000 | 152ms | 6.2MB | 9 / 29 | 0 | 0 | ✅ |
| [Message Scroller](/message-scroller) | 98ms | 1 / 57ms | 0.025 | 1096ms | 9.2MB | 190 / 291 | 0 | 0 | ✅ |
| [Attachment](/attachment) | 83ms | 1 / 54ms | 0.000 | 136ms | 5.3MB | 10 / 59 | 0 | 0 | ✅ |
| [Combobox](/combobox) | 81ms | 1 / 61ms | 0.000 | 144ms | 6.1MB | 10 / 13 | 0 | 0 | ✅ |
| [Select](/select) | 92ms | 1 / 65ms | 0.000 | 168ms | 8.6MB | 89 / 187 | 0 | 0 | ✅ |
| [Context Menu](/context-menu) | 87ms | 1 / 63ms | 0.000 | 144ms | 5.7MB | 13 / 16 | 0 | 0 | ✅ |
| [Popover](/popover) | 83ms | 1 / 62ms | 0.000 | 136ms | 5.3MB | 7 / 10 | 0 | 0 | ✅ |
| [Number Input](/number-input) | 81ms | 1 / 60ms | 0.000 | 136ms | 6.1MB | 8 / 11 | 0 | 0 | ✅ |
| [Radio Group](/radio-group) | 77ms | 1 / 55ms | 0.000 | 124ms | 4.9MB | 10 / 12 | 0 | 0 | ✅ |
| [Resizable](/resizable) | 76ms | 1 / 56ms | 0.000 | 120ms | 6.1MB | 11 / 12 | 0 | 0 | ✅ |
| [Sheet](/sheet) | 77ms | 1 / 58ms | 0.000 | 136ms | 5.1MB | 6 / 9 | 0 | 0 | ✅ |
| [Hover Card](/hover-card) | 78ms | 1 / 58ms | 0.000 | 148ms | 5.4MB | 6 / 9 | 0 | 0 | ✅ |
| [Questionnaire](/questionnaire) | 76ms | 1 / 56ms | 0.004 | 148ms | 8.1MB | 17 / 31 | 0 | 0 | ✅ |
| [Tooltip](/tooltip) | 78ms | 1 / 58ms | 0.000 | 140ms | 6.1MB | 10 / 12 | 0 | 0 | ✅ |
| [Toggle](/toggle) | 84ms | 1 / 62ms | 0.000 | 136ms | 5.4MB | 8 / 11 | 0 | 0 | ✅ |
| [Toggle Group](/toggle-group) | 80ms | 1 / 59ms | 0.000 | 132ms | 5.7MB | 12 / 15 | 0 | 0 | ✅ |
| [Empty](/empty) | 85ms | 1 / 61ms | 0.000 | 132ms | 5.8MB | 9 / 10 | 0 | 0 | ✅ |
| [Toast](/toast) | 76ms | 1 / 56ms | 0.000 | 116ms | 5.6MB | 9 / 11 | 0 | 0 | ✅ |
| [Table](/table) | 78ms | 1 / 59ms | 0.000 | 144ms | 7.6MB | 30 / 50 | 0 | 0 | ✅ |
| [Time Picker](/time-picker) | 84ms | 1 / 64ms | 0.000 | 160ms | 5.6MB | 8 / 12 | 0 | 0 | ✅ |
| [Accordion](/accordion) | 78ms | 1 / 57ms | 0.000 | 132ms | 5.3MB | 22 / 26 | 0 | 0 | ✅ |
| [Alert](/alert) | 82ms | 1 / 59ms | 0.000 | 136ms | 5.1MB | 6 / 9 | 0 | 0 | ✅ |
| [Aspect Ratio](/aspect-ratio) | 77ms | 1 / 56ms | 0.000 | 148ms | 4.8MB | 4 / 7 | 0 | 0 | ✅ |
| [Avatar](/avatar) | 82ms | 1 / 58ms | 0.000 | 128ms | 5.0MB | 6 / 8 | 0 | 0 | ✅ |
| [Badge](/badge) | 75ms | 1 / 55ms | 0.000 | 124ms | 5.0MB | 5 / 8 | 0 | 0 | ✅ |
| [Breadcrumb](/breadcrumb) | 78ms | 1 / 56ms | 0.000 | 124ms | 5.0MB | 5 / 6 | 0 | 0 | ✅ |
| [Button Group](/button-group) | 76ms | 1 / 55ms | 0.000 | 120ms | 5.2MB | 6 / 7 | 0 | 0 | ✅ |
| [Card](/card) | 74ms | 1 / 56ms | 0.000 | 120ms | 5.1MB | 6 / 11 | 0 | 0 | ✅ |
| [Checkbox](/checkbox) | 78ms | 1 / 59ms | 0.000 | 132ms | 5.1MB | 6 / 9 | 0 | 0 | ✅ |
| [Collapsible](/collapsible) | 80ms | 1 / 59ms | 0.000 | 148ms | 5.0MB | 4 / 7 | 0 | 0 | ✅ |
| [Field](/field) | 79ms | 1 / 58ms | 0.000 | 136ms | 5.4MB | 6 / 12 | 0 | 0 | ✅ |
| [Input](/input) | 82ms | 1 / 61ms | 0.000 | 136ms | 5.0MB | 6 / 9 | 0 | 0 | ✅ |
| [Input Group](/input-group) | 81ms | 1 / 62ms | 0.000 | 144ms | 5.2MB | 5 / 7 | 0 | 0 | ✅ |
| [Item](/item) | 77ms | 1 / 56ms | 0.000 | 120ms | 5.2MB | 5 / 6 | 0 | 0 | ✅ |
| [Kbd](/kbd) | 84ms | 1 / 64ms | 0.000 | 136ms | 4.9MB | 5 / 8 | 0 | 0 | ✅ |
| [Label](/label) | 81ms | 1 / 59ms | 0.000 | 148ms | 5.1MB | 4 / 7 | 0 | 0 | ✅ |
| [Pagination](/pagination) | 82ms | 1 / 61ms | 0.000 | 136ms | 5.4MB | 5 / 8 | 0 | 0 | ✅ |
| [Progress](/progress) | 81ms | 1 / 60ms | 0.000 | 136ms | 5.0MB | 6 / 9 | 0 | 0 | ✅ |
| [Scroll Area](/scroll-area) | 80ms | 1 / 60ms | 0.000 | 136ms | 5.3MB | 9 / 12 | 0 | 0 | ✅ |
| [Separator](/separator) | 74ms | 1 / 55ms | 0.000 | 132ms | 4.7MB | 3 / 5 | 0 | 0 | ✅ |
| [Sidebar](/sidebar) | 76ms | 1 / 56ms | 0.000 | 132ms | 5.0MB | 4 / 7 | 0 | 0 | ✅ |
| [Skeleton](/skeleton) | 76ms | 1 / 58ms | 0.000 | 120ms | 4.9MB | 5 / 17 | 0 | 0 | ✅ |
| [Spinner](/spinner) | 79ms | 1 / 57ms | 0.000 | 128ms | 5.0MB | 6 / 23 | 0 | 0 | ✅ |
| [Tabs](/tabs) | 78ms | 1 / 57ms | 0.000 | 132ms | 5.2MB | 5 / 8 | 0 | 0 | ✅ |
| [Textarea](/textarea) | 76ms | 1 / 56ms | 0.000 | 120ms | 4.8MB | 5 / 7 | 0 | 0 | ✅ |

## 明细

本次没有 console warning/error、未捕获异常或失败请求。

> 原始数据：<code>test-results/example-audit.json</code>（本地生成，不提交）。
> 用 <code>bun run test:e2e:strict</code> 把 console error / 未捕获异常 / 失败请求作为失败。
