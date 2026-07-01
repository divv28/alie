// ─────────────────────────────────────────────────────────────────────────────
// ALIE — Formatting Utilities
// ─────────────────────────────────────────────────────────────────────────────

/** Format an ISO timestamp to [YYYY-MM-DD HH:mm:ss] */
export function formatTimestamp(input?: string | Date): string {
  const d = input ? new Date(input) : new Date();
  if (isNaN(d.getTime())) return `[${new Date().toISOString().slice(0, 19).replace('T', ' ')}]`;
  return `[${d.toISOString().slice(0, 19).replace('T', ' ')}]`;
}

/** Format an ISO timestamp for display in charts and tables — "Jun 30 14:05" */
export function formatWindowTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    + ' '
    + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** Format an ISO timestamp for short chart X-axis — "14:05" or "Jun 30" */
export function formatChartTime(iso: string, windowType: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  if (windowType === 'daily') {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** Format a duration in hours as "Xh Ym" */
export function formatDuration(hours: number): string {
  if (!isFinite(hours) || hours < 0) return '—';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

/** Format a number as percentage string — "12.5%" or "+8.7%" */
export function formatPercent(value: number, signed = false): string {
  const pct = (value * 100).toFixed(1);
  if (signed && value > 0) return `+${pct}%`;
  return `${pct}%`;
}

/** Format a number as a signed percentage with color class */
export function getGrowthColor(value: number): string {
  if (value > 0) return 'text-accent-safe';
  if (value < 0) return 'text-accent-critical';
  return 'text-on-surface-variant';
}

/** Format a number with locale-aware commas */
export function formatNumber(value: number): string {
  return value.toLocaleString();
}

/** Truncate a string with ellipsis */
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + '…';
}
