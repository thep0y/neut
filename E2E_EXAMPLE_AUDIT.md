# dev 示例浏览器审计

生成时间：2026-12-02T03:24:30.730Z  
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
| [Date Picker](/) | 96ms | 1 / 69ms | 0.000 | 160ms | 5.5MB | 11 / 15 | 0 | 0 | ✅ |
| [Button](/button) | 81ms | 1 / 59ms | 0.000 | 124ms | 5.5MB | 8 / 9 | 0 | 0 | ✅ |
| [Carousel](/carousel) | 82ms | 1 / 62ms | 0.001 | 128ms | 5.6MB | 7 / 10 | 0 | 0 | ✅ |
| [Slider](/slider) | 77ms | 1 / 60ms | 0.000 | 148ms | 5.3MB | 8 / 11 | 0 | 0 | ✅ |
| [Switch](/switch) | 79ms | 1 / 58ms | 0.000 | 136ms | 5.1MB | 7 / 10 | 0 | 0 | ✅ |
| [Dialog](/dialog) | 87ms | 1 / 63ms | 0.000 | 136ms | 5.4MB | 9 / 16 | 0 | 0 | ✅ |
| [Drawer](/drawer) | 73ms | 1 / 55ms | 0.000 | 148ms | 5.7MB | 8 / 11 | 0 | 0 | ✅ |
| [Dropdown Menu](/dropdown-menu) | 82ms | 1 / 62ms | 0.000 | 136ms | 6.0MB | 18 / 21 | 0 | 0 | ✅ |
| [Alert Dialog](/alert-dialog) | 77ms | 1 / 57ms | 0.000 | 132ms | 5.1MB | 8 / 11 | 0 | 0 | ✅ |
| [Date Picker](/date-picker) | 85ms | 1 / 62ms | 0.000 | 136ms | 5.5MB | 12 / 16 | 0 | 0 | ✅ |
| [Data Table](/data-table) | 95ms | 1 / 69ms | 0.000 | 188ms | 6.2MB | 6 / 8 | 0 | 0 | ✅ |
| [Calendar](/calendar) | 96ms | 1 / 71ms | 0.000 | 172ms | 15.7MB | 74 / 126 | 0 | 0 | ✅ |
| [Bubble](/bubble) | 80ms | 1 / 58ms | 0.000 | 128ms | 6.1MB | 11 / 13 | 0 | 0 | ✅ |
| [Marker](/marker) | 86ms | 1 / 63ms | 0.000 | 144ms | 5.6MB | 10 / 56 | 0 | 0 | ✅ |
| [Message](/message) | 90ms | 1 / 65ms | 0.000 | 152ms | 6.1MB | 10 / 34 | 0 | 0 | ✅ |
| [Message Scroller](/message-scroller) | 103ms | 1 / 59ms | 0.000 | 1104ms | 8.5MB | 192 / 286 | 0 | 0 | ✅ |
| [Attachment](/attachment) | 91ms | 1 / 66ms | 0.000 | 140ms | 5.3MB | 11 / 60 | 0 | 0 | ✅ |
| [Combobox](/combobox) | 87ms | 1 / 69ms | 0.000 | 152ms | 6.1MB | 10 / 14 | 0 | 0 | ✅ |
| [Select](/select) | 85ms | 1 / 66ms | 0.000 | 136ms | 7.7MB | 90 / 187 | 0 | 0 | ✅ |
| [Context Menu](/context-menu) | 81ms | 1 / 60ms | 0.000 | 128ms | 5.7MB | 13 / 15 | 0 | 0 | ✅ |
| [Popover](/popover) | 81ms | 1 / 59ms | 0.000 | 148ms | 5.3MB | 6 / 9 | 0 | 0 | ✅ |
| [Number Input](/number-input) | 80ms | 1 / 61ms | 0.000 | 136ms | 6.1MB | 8 / 11 | 0 | 0 | ✅ |
| [Radio Group](/radio-group) | 86ms | 1 / 64ms | 0.000 | 136ms | 4.9MB | 10 / 13 | 0 | 0 | ✅ |
| [Resizable](/resizable) | 84ms | 1 / 63ms | 0.000 | 144ms | 6.1MB | 9 / 11 | 0 | 0 | ✅ |
| [Sheet](/sheet) | 89ms | 1 / 70ms | 0.000 | 144ms | 5.1MB | 5 / 8 | 0 | 0 | ✅ |
| [Hover Card](/hover-card) | 83ms | 1 / 64ms | 0.000 | 136ms | 5.4MB | 7 / 10 | 0 | 0 | ✅ |
| [Questionnaire](/questionnaire) | 77ms | 1 / 58ms | 0.000 | 144ms | 8.1MB | 15 / 29 | 0 | 0 | ✅ |
| [Tooltip](/tooltip) | 78ms | 1 / 58ms | 0.000 | 124ms | 6.1MB | 11 / 13 | 0 | 0 | ✅ |
| [Toggle](/toggle) | 79ms | 1 / 59ms | 0.000 | 136ms | 5.4MB | 9 / 12 | 0 | 0 | ✅ |
| [Toggle Group](/toggle-group) | 81ms | 1 / 64ms | 0.000 | 136ms | 5.7MB | 11 / 14 | 0 | 0 | ✅ |
| [Empty](/empty) | 78ms | 1 / 58ms | 0.000 | 136ms | 5.9MB | 9 / 12 | 0 | 0 | ✅ |
| [Toast](/toast) | 76ms | 1 / 57ms | 0.000 | 132ms | 5.6MB | 9 / 12 | 0 | 0 | ✅ |
| [Table](/table) | 80ms | 1 / 60ms | 0.000 | 136ms | 7.0MB | 33 / 54 | 0 | 0 | ✅ |
| [Time Picker](/time-picker) | 78ms | 1 / 59ms | 0.000 | 136ms | 5.7MB | 9 / 13 | 0 | 0 | ✅ |
| [Accordion](/accordion) | 80ms | 1 / 60ms | 0.000 | 136ms | 5.3MB | 19 / 25 | 0 | 0 | ✅ |
| [Alert](/alert) | 79ms | 1 / 58ms | 0.000 | 124ms | 5.1MB | 6 / 7 | 0 | 0 | ✅ |
| [Aspect Ratio](/aspect-ratio) | 86ms | 1 / 62ms | 0.000 | 144ms | 4.7MB | 5 / 8 | 0 | 0 | ✅ |
| [Avatar](/avatar) | 79ms | 1 / 56ms | 0.000 | 124ms | 5.0MB | 7 / 7 | 0 | 0 | ✅ |
| [Badge](/badge) | 80ms | 1 / 61ms | 0.000 | 132ms | 5.0MB | 4 / 7 | 0 | 0 | ✅ |
| [Breadcrumb](/breadcrumb) | 79ms | 1 / 60ms | 0.000 | 148ms | 5.1MB | 4 / 7 | 0 | 0 | ✅ |
| [Button Group](/button-group) | 84ms | 1 / 62ms | 0.000 | 136ms | 5.3MB | 6 / 9 | 0 | 0 | ✅ |
| [Card](/card) | 77ms | 1 / 57ms | 0.000 | 124ms | 5.1MB | 6 / 10 | 0 | 0 | ✅ |
| [Checkbox](/checkbox) | 83ms | 1 / 61ms | 0.000 | 128ms | 5.1MB | 6 / 8 | 0 | 0 | ✅ |
| [Collapsible](/collapsible) | 81ms | 1 / 61ms | 0.000 | 136ms | 5.0MB | 5 / 8 | 0 | 0 | ✅ |
| [Field](/field) | 90ms | 1 / 68ms | 0.000 | 148ms | 5.4MB | 6 / 12 | 0 | 0 | ✅ |
| [Input](/input) | 78ms | 1 / 59ms | 0.000 | 136ms | 5.0MB | 5 / 8 | 0 | 0 | ✅ |
| [Input Group](/input-group) | 78ms | 1 / 56ms | 0.000 | 132ms | 5.2MB | 6 / 9 | 0 | 0 | ✅ |
| [Item](/item) | 81ms | 1 / 58ms | 0.000 | 136ms | 5.1MB | 5 / 8 | 0 | 0 | ✅ |
| [Kbd](/kbd) | 78ms | 1 / 58ms | 0.000 | 132ms | 4.7MB | 4 / 7 | 0 | 0 | ✅ |
| [Label](/label) | 72ms | 1 / 56ms | 0.000 | 132ms | 5.1MB | 4 / 8 | 0 | 0 | ✅ |
| [Pagination](/pagination) | 76ms | 1 / 58ms | 0.000 | 136ms | 5.3MB | 5 / 8 | 0 | 0 | ✅ |
| [Progress](/progress) | 79ms | 1 / 59ms | 0.000 | 132ms | 4.8MB | 5 / 8 | 0 | 0 | ✅ |
| [Scroll Area](/scroll-area) | 78ms | 1 / 55ms | 0.000 | 120ms | 5.2MB | 9 / 10 | 0 | 0 | ✅ |
| [Separator](/separator) | 77ms | 1 / 57ms | 0.000 | 128ms | 4.7MB | 4 / 8 | 0 | 0 | ✅ |
| [Sidebar](/sidebar) | 78ms | 1 / 57ms | 0.000 | 120ms | 5.0MB | 4 / 5 | 0 | 0 | ✅ |
| [Skeleton](/skeleton) | 75ms | 1 / 57ms | 0.000 | 148ms | 4.7MB | 4 / 19 | 0 | 0 | ✅ |
| [Spinner](/spinner) | 79ms | 1 / 60ms | 0.000 | 148ms | 5.0MB | 5 / 22 | 0 | 0 | ✅ |
| [Tabs](/tabs) | 87ms | 1 / 63ms | 0.000 | 140ms | 5.2MB | 5 / 8 | 0 | 0 | ✅ |
| [Textarea](/textarea) | 88ms | 1 / 65ms | 0.000 | 144ms | 4.8MB | 4 / 7 | 0 | 0 | ✅ |

## 明细

本次没有 console warning/error、未捕获异常或失败请求。

> 原始数据：<code>test-results/example-audit.json</code>（本地生成，不提交）。
> 用 <code>bun run test:e2e:strict</code> 把 console error / 未捕获异常 / 失败请求作为失败。
