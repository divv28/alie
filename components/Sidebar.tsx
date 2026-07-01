'use client';

import { useCallback, useRef, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { GripVertical, Radio, ChevronUp, ChevronDown } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import {
  setSelectedWindowType,
  toggleTrapnet,
  toggleAutoFlag,
  setAnomalyThresholds,
} from '../redux/systemSlice';
import { WindowType, AnomalyThresholds } from '../types';

/* ─── Window Pill Button ───────────────────────────────────────────────────── */

function WindowPill({
  label,
  value,
  selected,
  onSelect,
}: {
  label: string;
  value: WindowType;
  selected: boolean;
  onSelect: (v: WindowType) => void;
}) {
  return (
    <button
      onClick={() => onSelect(value)}
      className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
        selected
          ? 'bg-primary text-on-primary'
          : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
      }`}
    >
      {label}
    </button>
  );
}

/* ─── Number Input with Stepper ────────────────────────────────────────────── */

function ThresholdInput({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <span className="text-xs text-on-surface-variant">{label}</span>
      <div className="flex items-center gap-0.5 bg-surface-container rounded-md">
        <button
          onClick={() => onChange(Math.max(0, +(value - step).toFixed(4)))}
          className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
          aria-label={`Decrease ${label}`}
        >
          <ChevronDown size={12} />
        </button>
        <input
          type="number"
          value={value}
          step={step}
          min={0}
          onChange={(e) => onChange(Math.max(0, parseFloat(e.target.value) || 0))}
          className="w-14 text-center text-xs font-mono bg-transparent text-on-surface border-0 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          onClick={() => onChange(+(value + step).toFixed(4))}
          className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
          aria-label={`Increase ${label}`}
        >
          <ChevronUp size={12} />
        </button>
      </div>
    </div>
  );
}

/* ─── Sidebar ───────────────────────────────────────────────────────────────── */

interface SidebarProps {
  width: number;
  onWidthChange: (w: number) => void;
}

export default function Sidebar({ width, onWidthChange }: SidebarProps) {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const selectedWindowType = useAppSelector((s) => s.system.selectedWindowType);
  const thresholds = useAppSelector((s) => s.system.anomalyThresholds);
  const autoFlagEnabled = useAppSelector((s) => s.system.autoFlagEnabled);
  const trapnetEnabled = useAppSelector((s) => s.system.trapnetEnabled);
  const batchRows = useAppSelector((s) => s.batch.rows);
  const trapDeployments = useAppSelector((s) => s.trap.deployments);
  const bannedIPs = useAppSelector((s) => s.trap.bannedIPs);

  const isResizing = useRef(false);

  /* ── Latest batch row for selected window type ────────────────────────── */
  const latestRow = useMemo(() => {
    const filtered = batchRows.filter((r) => r.window_type === selectedWindowType);
    return filtered.length > 0 ? filtered[filtered.length - 1] : null;
  }, [batchRows, selectedWindowType]);

  /* ── Drag-to-resize handler ──────────────────────────────────────────── */
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      isResizing.current = true;
      const startX = e.clientX;
      const startWidth = width;

      const onMove = (ev: MouseEvent) => {
        if (!isResizing.current) return;
        const delta = startX - ev.clientX;
        onWidthChange(Math.min(400, Math.max(220, startWidth + delta)));
      };

      const onUp = () => {
        isResizing.current = false;
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };

      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [width, onWidthChange],
  );

  /* ── Threshold updater ───────────────────────────────────────────────── */
  const updateThreshold = (key: keyof AnomalyThresholds, value: number) => {
    dispatch(setAnomalyThresholds({ [key]: value }));
  };

  const isActionsPage = pathname === '/actions';
  const isTrapnetPage = pathname === '/trapnet';

  return (
    <aside
      className="fixed right-0 top-header-height bottom-0 bg-bg-surface border-l border-border-grid flex flex-col z-40"
      style={{ width }}
    >
      {/* ── Drag handle (left edge) ──────────────────────────────────── */}
      <div
        className="resize-handle"
        onMouseDown={handleMouseDown}
        title="Drag to resize"
      >
        <GripVertical
          size={12}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-on-surface-variant opacity-30"
        />
      </div>

      {/* ── Title ────────────────────────────────────────────────────── */}
      <div className="px-4 pt-5 pb-4 border-b border-border-grid">
        <p className="text-[10px] font-sans font-semibold text-on-surface-variant uppercase tracking-widest">
          Pipeline Control
        </p>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {/* ── Window Selector ─────────────────────────────────────────── */}
        <div className="px-4 py-4 border-b border-border-grid">
          <p className="text-[10px] font-sans font-semibold text-on-surface-variant uppercase tracking-widest mb-3">
            Window Type
          </p>
          <div className="flex gap-1 p-1 bg-surface-container rounded-lg">
            <WindowPill label="5min" value="5min" selected={selectedWindowType === '5min'} onSelect={(v) => dispatch(setSelectedWindowType(v))} />
            <WindowPill label="Hourly" value="hourly" selected={selectedWindowType === 'hourly'} onSelect={(v) => dispatch(setSelectedWindowType(v))} />
            <WindowPill label="Daily" value="daily" selected={selectedWindowType === 'daily'} onSelect={(v) => dispatch(setSelectedWindowType(v))} />
          </div>
        </div>

        {/* ── Pipeline Quick Stats ────────────────────────────────────── */}
        <div className="px-4 py-4 border-b border-border-grid">
          <p className="text-[10px] font-sans font-semibold text-on-surface-variant uppercase tracking-widest mb-3">
            Quick Stats
          </p>
          <div className="space-y-2">
            {[
              { label: 'Request Count', value: latestRow ? latestRow.request_count.toLocaleString() : '—', accent: 'text-on-surface' },
              { label: 'Error Rate', value: latestRow ? `${(latestRow.error_rate * 100).toFixed(1)}%` : '—', accent: latestRow && latestRow.error_rate > 0.1 ? 'text-accent-critical' : 'text-on-surface' },
              { label: 'Burst Score', value: latestRow ? latestRow.burst_score.toFixed(2) : '—', accent: latestRow && latestRow.burst_score > 3.0 ? 'text-accent-critical' : latestRow && latestRow.burst_score > 2.0 ? 'text-accent-warning' : 'text-on-surface' },
            ].map(({ label, value, accent }) => (
              <div key={label} className="flex justify-between items-center py-1.5 px-3 rounded-lg bg-surface-container">
                <span className="text-xs text-on-surface-variant">{label}</span>
                <span className={`text-xs font-mono font-semibold ${accent}`}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Last Pipeline Run ───────────────────────────────────────── */}
        <div className="px-4 py-4 border-b border-border-grid">
          <p className="text-[10px] font-sans font-semibold text-on-surface-variant uppercase tracking-widest mb-2">
            Last Pipeline Run
          </p>
          <p className="text-xs font-mono text-on-surface">
            {latestRow
              ? new Date(latestRow.window_start).toLocaleString('en-GB', {
                  day: '2-digit', month: 'short', year: 'numeric',
                  hour: '2-digit', minute: '2-digit', second: '2-digit',
                })
              : '—'}
          </p>
        </div>

        {/* ── Anomaly Detection Thresholds (only on /actions) ─────────── */}
        {isActionsPage && (
          <div className="px-4 py-4 border-b border-border-grid">
            <p className="text-[10px] font-sans font-semibold text-on-surface-variant uppercase tracking-widest mb-3">
              Anomaly Thresholds
            </p>
            <div className="space-y-0.5">
              <ThresholdInput label="Error Rate" value={thresholds.error_rate} step={0.01} onChange={(v) => updateThreshold('error_rate', v)} />
              <ThresholdInput label="Burst Score" value={thresholds.burst_score} step={0.5} onChange={(v) => updateThreshold('burst_score', v)} />
              <ThresholdInput label="Failed Auth Rate" value={thresholds.failed_auth_rate} step={0.01} onChange={(v) => updateThreshold('failed_auth_rate', v)} />
              <ThresholdInput label="Off-Hours Ratio" value={thresholds.off_hours_ratio} step={0.05} onChange={(v) => updateThreshold('off_hours_ratio', v)} />
              <ThresholdInput label="Growth Rate" value={thresholds.traffic_growth_rate} step={0.05} onChange={(v) => updateThreshold('traffic_growth_rate', v)} />
            </div>

            {/* Auto-flag toggle */}
            <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-border-grid">
              <div className="min-w-0">
                <p className="text-sm text-on-surface font-medium">Auto-flag windows</p>
                <p className="text-xs text-on-surface-variant mt-0.5">Flag windows exceeding thresholds</p>
              </div>
              <button
                onClick={() => dispatch(toggleAutoFlag())}
                className={`toggle-track mt-0.5 ${autoFlagEnabled ? 'active' : ''}`}
                role="switch"
                aria-checked={autoFlagEnabled}
                aria-label="Auto-flag windows"
              >
                <span className="toggle-thumb" />
              </button>
            </div>
          </div>
        )}

        {/* ── TrapNet Engine (only on /trapnet) ──────────────────────── */}
        {isTrapnetPage && (
          <div className="px-4 py-4 border-b border-border-grid">
            <p className="text-[10px] font-sans font-semibold text-on-surface-variant uppercase tracking-wider mb-3">
              TrapNet Engine
            </p>
            <button
              onClick={() => dispatch(toggleTrapnet())}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border transition-colors ${
                trapnetEnabled
                  ? 'border-[#10b981]/40 bg-[#10b981]/8'
                  : 'border-border-grid bg-surface-container'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Radio size={14} className={trapnetEnabled ? 'text-[#10b981]' : 'text-on-surface-variant'} />
                <span className={`text-xs font-sans font-medium ${
                  trapnetEnabled ? 'text-[#10b981]' : 'text-on-surface-variant'
                }`}>
                  {trapnetEnabled ? 'Armed' : 'Dormant'}
                </span>
              </div>
              <div className={`w-8 h-[18px] rounded-full relative transition-colors ${
                trapnetEnabled ? 'bg-[#10b981]' : 'bg-border-grid'
              }`}>
                <span className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow-sm transition-transform ${
                  trapnetEnabled ? 'left-[16px]' : 'left-[2px]'
                }`} />
              </div>
            </button>

            <div className="space-y-2 mt-3">
              <div className="flex justify-between items-center py-1.5 px-3 rounded-lg bg-surface-container">
                <span className="text-xs text-on-surface-variant">Active Traps</span>
                <span className="text-xs font-mono font-semibold text-accent-safe">
                  {trapDeployments.filter(d => d.status === 'ACTIVE').length}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 px-3 rounded-lg bg-surface-container">
                <span className="text-xs text-on-surface-variant">IPs Caught</span>
                <span className="text-xs font-mono font-semibold text-accent-critical">
                  {bannedIPs.length}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-t border-border-grid">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-safe status-pulse" />
          <span className="text-[10px] font-sans text-on-surface-variant">Engine operational</span>
        </div>
      </div>
    </aside>
  );
}
