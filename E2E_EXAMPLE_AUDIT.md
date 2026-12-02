# dev 示例浏览器审计

生成时间：2026-12-02T02:58:06.426Z  
视口：1440×900，Chromium headless，单 worker，逐页加载后滚动一遍。

## 汇总

- 页面：59
- 无 console error：59/59
- 有 console error：0
- 有 console warning：0
- 单次长任务 ≥200ms：2
- 加载耗时 ≥2s：0

状态含义：✅ 无错误且无明显性能信号；⚠️ 有 warning 或长任务/CLS/LCP/加载耗时偏高；❌ 有 console error、未捕获异常或失败请求。

## 逐页结果

| 页面 | Load | Long tasks (n / max) | CLS | LCP | JS heap | Layout/样式重算 | 警告 | 错误 | 状态 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| [Date Picker](/) | 104ms | 1 / 71ms | 0.000 | 184ms | 5.3MB | 3 / 6 | 0 | 0 | ✅ |
| [Button](/button) | 88ms | 1 / 63ms | 0.000 | 140ms | 5.3MB | 3 / 5 | 0 | 0 | ✅ |
| [Carousel](/carousel) | 82ms | 1 / 59ms | 0.000 | 132ms | 5.4MB | 4 / 5 | 0 | 0 | ✅ |
| [Slider](/slider) | 94ms | 1 / 72ms | 0.000 | 156ms | 5.2MB | 2 / 5 | 0 | 0 | ✅ |
| [Switch](/switch) | 85ms | 1 / 67ms | 0.000 | 148ms | 5.1MB | 2 / 6 | 0 | 0 | ✅ |
| [Dialog](/dialog) | 118ms | 1 / 86ms | 0.000 | 188ms | 5.3MB | 3 / 9 | 0 | 0 | ✅ |
| [Drawer](/drawer) | 285ms | 1 / 190ms | 0.000 | 460ms | 5.6MB | 2 / 4 | 0 | 0 | ✅ |
| [Dropdown Menu](/dropdown-menu) | 304ms | 2 / 202ms | 0.000 | 544ms | 5.5MB | 3 / 5 | 0 | 0 | ⚠️ |
| [Alert Dialog](/alert-dialog) | 91ms | 1 / 65ms | 0.000 | 140ms | 5.1MB | 3 / 5 | 0 | 0 | ✅ |
| [Date Picker](/date-picker) | 113ms | 2 / 89ms | 0.000 | 304ms | 5.3MB | 3 / 6 | 0 | 0 | ✅ |
| [Data Table](/data-table) | 148ms | 2 / 114ms | 0.000 | 316ms | 6.2MB | 4 / 7 | 0 | 0 | ✅ |
| [Calendar](/calendar) | 152ms | 3 / 141ms | 0.000 | 364ms | 15.7MB | 68 / 119 | 0 | 0 | ✅ |
| [Bubble](/bubble) | 147ms | 1 / 112ms | 0.000 | 264ms | 6.0MB | 2 / 4 | 0 | 0 | ✅ |
| [Marker](/marker) | 96ms | 1 / 72ms | 0.000 | 156ms | 5.5MB | 2 / 55 | 0 | 0 | ✅ |
| [Message](/message) | 93ms | 1 / 72ms | 0.000 | 188ms | 6.3MB | 3 / 22 | 0 | 0 | ✅ |
| [Message Scroller](/message-scroller) | 190ms | 2 / 224ms | 0.002 | 1420ms | 10.9MB | 160 / 293 | 0 | 0 | ⚠️ |
| [Attachment](/attachment) | 97ms | 1 / 72ms | 0.000 | 172ms | 5.2MB | 4 / 59 | 0 | 0 | ✅ |
| [Combobox](/combobox) | 104ms | 1 / 76ms | 0.000 | 180ms | 5.9MB | 3 / 7 | 0 | 0 | ✅ |
| [Select](/select) | 90ms | 2 / 66ms | 0.000 | 204ms | 9.6MB | 65 / 161 | 0 | 0 | ✅ |
| [Context Menu](/context-menu) | 86ms | 1 / 64ms | 0.000 | 144ms | 5.5MB | 3 / 6 | 0 | 0 | ✅ |
| [Popover](/popover) | 81ms | 1 / 62ms | 0.000 | 148ms | 5.2MB | 2 / 6 | 0 | 0 | ✅ |
| [Number Input](/number-input) | 89ms | 1 / 67ms | 0.000 | 152ms | 6.2MB | 3 / 5 | 0 | 0 | ✅ |
| [Radio Group](/radio-group) | 85ms | 1 / 64ms | 0.000 | 144ms | 6.0MB | 3 / 5 | 0 | 0 | ✅ |
| [Resizable](/resizable) | 77ms | 1 / 57ms | 0.000 | 136ms | 5.9MB | 3 / 5 | 0 | 0 | ✅ |
| [Sheet](/sheet) | 77ms | 1 / 60ms | 0.000 | 132ms | 5.1MB | 2 / 5 | 0 | 0 | ✅ |
| [Hover Card](/hover-card) | 85ms | 1 / 60ms | 0.000 | 144ms | 5.3MB | 3 / 6 | 0 | 0 | ✅ |
| [Questionnaire](/questionnaire) | 94ms | 2 / 68ms | 0.000 | 244ms | 7.7MB | 3 / 14 | 0 | 0 | ✅ |
| [Tooltip](/tooltip) | 83ms | 1 / 61ms | 0.000 | 140ms | 6.0MB | 3 / 5 | 0 | 0 | ✅ |
| [Toggle](/toggle) | 87ms | 1 / 64ms | 0.000 | 144ms | 5.2MB | 3 / 6 | 0 | 0 | ✅ |
| [Toggle Group](/toggle-group) | 82ms | 1 / 63ms | 0.000 | 160ms | 5.5MB | 2 / 4 | 0 | 0 | ✅ |
| [Empty](/empty) | 92ms | 1 / 67ms | 0.000 | 168ms | 5.7MB | 4 / 5 | 0 | 0 | ✅ |
| [Toast](/toast) | 82ms | 1 / 60ms | 0.000 | 132ms | 5.4MB | 3 / 5 | 0 | 0 | ✅ |
| [Table](/table) | 90ms | 2 / 67ms | 0.000 | 188ms | 7.2MB | 27 / 47 | 0 | 0 | ✅ |
| [Time Picker](/time-picker) | 81ms | 1 / 62ms | 0.000 | 136ms | 5.5MB | 2 / 4 | 0 | 0 | ✅ |
| [Accordion](/accordion) | 86ms | 1 / 63ms | 0.000 | 136ms | 5.2MB | 17 / 20 | 0 | 0 | ✅ |
| [Alert](/alert) | 81ms | 1 / 61ms | 0.000 | 128ms | 5.1MB | 3 / 5 | 0 | 0 | ✅ |
| [Aspect Ratio](/aspect-ratio) | 80ms | 1 / 58ms | 0.000 | 132ms | 4.8MB | 2 / 5 | 0 | 0 | ✅ |
| [Avatar](/avatar) | 94ms | 1 / 70ms | 0.000 | 156ms | 5.0MB | 3 / 5 | 0 | 0 | ✅ |
| [Badge](/badge) | 84ms | 1 / 61ms | 0.000 | 136ms | 5.0MB | 2 / 5 | 0 | 0 | ✅ |
| [Breadcrumb](/breadcrumb) | 79ms | 1 / 59ms | 0.000 | 140ms | 5.1MB | 3 / 6 | 0 | 0 | ✅ |
| [Button Group](/button-group) | 79ms | 1 / 58ms | 0.000 | 132ms | 5.1MB | 3 / 5 | 0 | 0 | ✅ |
| [Card](/card) | 81ms | 1 / 61ms | 0.000 | 148ms | 5.1MB | 2 / 7 | 0 | 0 | ✅ |
| [Checkbox](/checkbox) | 85ms | 1 / 64ms | 0.000 | 144ms | 5.1MB | 3 / 6 | 0 | 0 | ✅ |
| [Collapsible](/collapsible) | 79ms | 1 / 61ms | 0.000 | 148ms | 5.0MB | 2 / 5 | 0 | 0 | ✅ |
| [Field](/field) | 86ms | 1 / 66ms | 0.000 | 140ms | 5.3MB | 3 / 8 | 0 | 0 | ✅ |
| [Input](/input) | 82ms | 1 / 63ms | 0.000 | 148ms | 5.0MB | 2 / 5 | 0 | 0 | ✅ |
| [Input Group](/input-group) | 92ms | 1 / 67ms | 0.000 | 144ms | 5.2MB | 3 / 5 | 0 | 0 | ✅ |
| [Item](/item) | 88ms | 1 / 63ms | 0.000 | 144ms | 5.1MB | 3 / 6 | 0 | 0 | ✅ |
| [Kbd](/kbd) | 92ms | 1 / 64ms | 0.000 | 152ms | 4.9MB | 3 / 4 | 0 | 0 | ✅ |
| [Label](/label) | 83ms | 1 / 61ms | 0.000 | 132ms | 5.1MB | 3 / 5 | 0 | 0 | ✅ |
| [Pagination](/pagination) | 88ms | 1 / 64ms | 0.000 | 136ms | 5.3MB | 3 / 5 | 0 | 0 | ✅ |
| [Progress](/progress) | 83ms | 1 / 62ms | 0.000 | 148ms | 5.0MB | 2 / 5 | 0 | 0 | ✅ |
| [Scroll Area](/scroll-area) | 81ms | 1 / 61ms | 0.000 | 148ms | 5.3MB | 3 / 6 | 0 | 0 | ✅ |
| [Separator](/separator) | 85ms | 1 / 62ms | 0.000 | 136ms | 4.7MB | 3 / 6 | 0 | 0 | ✅ |
| [Sidebar](/sidebar) | 75ms | 1 / 57ms | 0.000 | 120ms | 5.0MB | 3 / 5 | 0 | 0 | ✅ |
| [Skeleton](/skeleton) | 82ms | 1 / 62ms | 0.000 | 136ms | 4.7MB | 3 / 17 | 0 | 0 | ✅ |
| [Spinner](/spinner) | 80ms | 1 / 60ms | 0.000 | 128ms | 5.0MB | 2 / 15 | 0 | 0 | ✅ |
| [Tabs](/tabs) | 88ms | 1 / 68ms | 0.000 | 148ms | 5.2MB | 2 / 5 | 0 | 0 | ✅ |
| [Textarea](/textarea) | 84ms | 1 / 61ms | 0.000 | 136ms | 4.9MB | 3 / 6 | 0 | 0 | ✅ |

## 明细

本次没有 console warning/error、未捕获异常或失败请求。

> 原始数据：<code>test-results/example-audit.json</code>（本地生成，不提交）。
> 用 <code>bun run test:e2e:strict</code> 把 console error / 未捕获异常 / 失败请求作为失败。
