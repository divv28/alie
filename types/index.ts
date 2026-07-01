// ─────────────────────────────────────────────────────────────────────────────
// ALIE Frontend Type Definitions — Batch Analytics + TrapNet
//
// Naming convention:
//   • snake_case fields match the raw CSV / JSON keys from the batch pipeline.
//   • TrapNet types retain camelCase aliases for backward compatibility.
// ─────────────────────────────────────────────────────────────────────────────

// ─── Window Type ──────────────────────────────────────────────────────────────
export type WindowType = '5min' | 'hourly' | 'daily';

// ─── Batch Statistics Row ─────────────────────────────────────────────────────
/** One row per processed time window from batch_statistics.csv — 104 features */
export interface BatchStatisticsRow {
  // ── Identity ───────────────────────────────────────────────────────────────
  window_start: string;        // ISO timestamp
  window_type: WindowType;

  // ── Volume ─────────────────────────────────────────────────────────────────
  request_count: number;
  request_rate_per_sec: number;
  unique_endpoint_count: number;
  dominant_endpoint: string;
  dominant_endpoint_freq: number;

  // ── Latency ────────────────────────────────────────────────────────────────
  avg_latency_ms: number;
  min_latency_ms: number;
  max_latency_ms: number;
  std_latency_ms: number;
  p50_latency_ms: number;
  p95_latency_ms: number;
  p99_latency_ms: number;

  // ── Status Codes ───────────────────────────────────────────────────────────
  status_2xx_count: number;
  status_3xx_count: number;
  status_4xx_count: number;
  status_5xx_count: number;
  success_rate: number;
  error_rate: number;
  client_error_rate: number;
  server_error_rate: number;

  // ── Security ───────────────────────────────────────────────────────────────
  failed_auth_count: number;
  failed_auth_rate: number;
  authz_failure_count: number;
  authz_failure_rate: number;
  gateway_block_count: number;
  gateway_block_rate: number;

  // ── Identity / Clients ─────────────────────────────────────────────────────
  unique_client_ip_count: number;
  unique_user_count: number;
  requests_per_ip: number;

  // ── Payload ────────────────────────────────────────────────────────────────
  request_bytes_total: number;
  request_bytes_mean: number;
  request_bytes_max: number;
  request_bytes_p95: number;
  response_bytes_total: number;
  response_bytes_mean: number;
  response_bytes_max: number;

  // ── Temporal ───────────────────────────────────────────────────────────────
  hour_of_day: number;
  day_of_week: number;
  is_weekend: number;          // 0 or 1
  is_business_hours: number;   // 0 or 1
  off_hours_ratio: number;

  // ── Burst & Growth ─────────────────────────────────────────────────────────
  burst_score: number;
  peak_rps: number;
  mean_rps: number;
  traffic_growth_rate: number;

  // ── Historical ─────────────────────────────────────────────────────────────
  historical_top_endpoint: string;
  historical_top_endpoint_avg_count: number;
  historical_unique_endpoint_count: number;
  historical_total_avg_requests: number;

  // ── Top 10 Endpoints ───────────────────────────────────────────────────────
  top_endpoint_1: string;
  top_endpoint_2: string;
  top_endpoint_3: string;
  top_endpoint_4: string;
  top_endpoint_5: string;
  top_endpoint_6: string;
  top_endpoint_7: string;
  top_endpoint_8: string;
  top_endpoint_9: string;
  top_endpoint_10: string;
  top_endpoint_1_count: number;
  top_endpoint_2_count: number;
  top_endpoint_3_count: number;
  top_endpoint_4_count: number;
  top_endpoint_5_count: number;
  top_endpoint_6_count: number;
  top_endpoint_7_count: number;
  top_endpoint_8_count: number;
  top_endpoint_9_count: number;
  top_endpoint_10_count: number;
  top_endpoint_1_freq: number;
  top_endpoint_2_freq: number;
  top_endpoint_3_freq: number;
  top_endpoint_4_freq: number;
  top_endpoint_5_freq: number;
  top_endpoint_6_freq: number;
  top_endpoint_7_freq: number;
  top_endpoint_8_freq: number;
  top_endpoint_9_freq: number;
  top_endpoint_10_freq: number;

  // ── HTTP Methods ───────────────────────────────────────────────────────────
  method_get_count: number;
  method_post_count: number;
  method_put_count: number;
  method_delete_count: number;
  method_patch_count: number;
  method_get_ratio: number;
  method_post_ratio: number;
  method_put_ratio: number;
  method_delete_ratio: number;
  method_patch_ratio: number;
}

// ─── Historical API Frequency ─────────────────────────────────────────────────
/** Rolling average endpoint usage from historical_api_freq.csv */
export interface HistoricalApiFreqRow {
  endpoint: string;
  window_type: WindowType;
  avg_request_count: number;
  window_start: string;
}

// ─── Raw Telemetry ────────────────────────────────────────────────────────────
/** One row per API request from raw telemetry CSV */
export interface RawTelemetryRow {
  timestamp: string;
  client_ip: string;
  user_id: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  status_code: number;
  latency_ms: number;
  request_bytes: number;
  response_bytes: number;
  auth_result: 'success' | 'failed' | 'none';
  gateway_action: 'allow' | 'rate_limit' | 'block';
  service: string;
  region: string;
}

// ─── Tickets ──────────────────────────────────────────────────────────────────
export type TicketSeverity = 'Low' | 'Medium' | 'High';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';
export type AffectedMetric = 'Error Rate' | 'Burst Score' | 'Failed Auth Rate' | 'Off-Hours Ratio' | 'Traffic Growth Rate' | 'Other';

export interface Ticket {
  id: string;
  title: string;
  window_ref: string;          // window_start of the batch row
  affected_metric: AffectedMetric;
  severity: TicketSeverity;
  status: TicketStatus;
  description: string;
  assigned_to: string;
  created_at: string;          // ISO timestamp
  resolved_at: string | null;  // ISO timestamp or null
}

// ─── Anomaly Thresholds ───────────────────────────────────────────────────────
export interface AnomalyThresholds {
  error_rate: number;            // default 0.10
  burst_score: number;           // default 3.0
  failed_auth_rate: number;      // default 0.08
  off_hours_ratio: number;       // default 0.5
  traffic_growth_rate: number;   // default 0.25
}

// ─── Flagged Window (computed, not stored) ────────────────────────────────────
export interface FlaggedWindow {
  window_start: string;
  window_type: WindowType;
  flagged_metric: string;
  actual_value: number;
  threshold: number;
  deviation_pct: number;        // how far over threshold as percentage
}

// ═══════════════════════════════════════════════════════════════════════════════
// TRAPNET TYPES — Kept from original product
// ═══════════════════════════════════════════════════════════════════════════════

// ─── TrapNet ──────────────────────────────────────────────────────────────────
/** Mirrors original TrapDeploymentSchema. */
export interface TrapDeployment {
  id: string;
  path: string;
  type: 'Honeypot' | 'Tarpit' | 'Decoy Payload';
  status: 'ACTIVE' | 'TRAPPED' | 'INACTIVE';
  /** ISO-8601 datetime string */
  deployed_at: string;
  /** @deprecated Use deployed_at */
  deployedAt?: string;
}

// ─── Banned IPs ───────────────────────────────────────────────────────────────
/** Mirrors original BannedIPSchema. */
export interface BannedIP {
  id: string;
  /** ISO-8601 datetime string */
  created_at: string;
  url: string;
  ip: string;
  reason: string;
  /** @deprecated Use created_at */
  timestamp?: string;
}

// ─── Forensic Payloads ────────────────────────────────────────────────────────
/** Mirrors original ForensicPayloadSchema. */
export interface ForensicPayload {
  id: string;
  /** ISO-8601 datetime string */
  created_at: string;
  /** Raw captured HTTP headers as a single string */
  header: string;
  /** Arbitrary captured payload — may be a JSON object or a raw string */
  payload_data: unknown;
  /** ALIE signature label (e.g. "SQLi", "XSS", "RCE") */
  signature: string;
  /** @deprecated Use created_at */
  timestamp?: string;
  /** @deprecated Use payload_data */
  payload?: string;
}
