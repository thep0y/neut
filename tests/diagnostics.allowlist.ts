/**
 * Solid 诊断按测试文件的豁免表。
 *
 * 只登记"测试替身/夹具自身缺陷"这类条目：组件库源码的告警必须修掉，
 * 不允许在这里放行。
 */
export interface DiagnosticsAllowance {
  code: string;
  reason: string;
}

export const diagnosticsAllowlist = new Map<string, DiagnosticsAllowance[]>();
