'use client';

import { useState, useMemo } from 'react';
import { useAppSelector, useAppDispatch } from '../../redux/hooks';
import { addTicket, resolveTicket, setTicketStatus } from '../../redux/ticketSlice';
import { formatTimestamp, formatDuration, formatPercent, formatWindowTime } from '../../utils/formatTimestamp';
import {
  createColumnHelper, flexRender, getCoreRowModel, getSortedRowModel, useReactTable
} from '@tanstack/react-table';
import { Ticket, TicketSeverity, TicketStatus, AffectedMetric, FlaggedWindow } from '../../types';

export default function ActionsTicketsPage() {
  const dispatch = useAppDispatch();
  const tickets = useAppSelector(s => s.ticket.tickets);
  const autoFlagEnabled = useAppSelector(s => s.system.autoFlagEnabled);
  const thresholds = useAppSelector(s => s.system.anomalyThresholds);
  const batchRows = useAppSelector(s => s.batch.rows);

  // ── Form State ─────────────────────────────────────────────────────────────
  const [title, setTitle] = useState('');
  const [windowRef, setWindowRef] = useState('');
  const [metric, setMetric] = useState<AffectedMetric>('Other');
  const [severity, setSeverity] = useState<TicketSeverity>('Medium');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  const recentWindows = useMemo(() => batchRows.slice(-20).reverse(), [batchRows]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    const newTicket: Ticket = {
      id: `TKT-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
      title,
      window_ref: windowRef || new Date().toISOString(),
      affected_metric: metric,
      severity,
      status: 'Open',
      description,
      assigned_to: assignedTo || 'Unassigned',
      created_at: new Date().toISOString(),
      resolved_at: null,
    };
    dispatch(addTicket(newTicket));
    setTitle('');
    setDescription('');
    setAssignedTo('');
  };

  // ── Table State & Data ─────────────────────────────────────────────────────
  const [filterSeverity, setFilterSeverity] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');

  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      if (filterSeverity !== 'All' && t.severity !== filterSeverity) return false;
      if (filterStatus !== 'All' && t.status !== filterStatus) return false;
      return true;
    });
  }, [tickets, filterSeverity, filterStatus]);

  const columnHelper = createColumnHelper<Ticket>();
  const columns = useMemo(() => [
    columnHelper.accessor('id', {
      header: 'ID',
      cell: info => <span className="font-mono text-[11px] font-semibold">{info.getValue()}</span>,
    }),
    columnHelper.accessor('title', {
      header: 'Title',
      cell: info => <span className="font-medium">{info.getValue()}</span>,
    }),
    columnHelper.accessor('window_ref', {
      header: 'Window',
      cell: info => <span className="font-mono text-[11px]" title={info.getValue()}>{formatWindowTime(info.getValue())}</span>,
    }),
    columnHelper.accessor('affected_metric', {
      header: 'Metric',
      cell: info => <span className="text-[11px]">{info.getValue()}</span>,
    }),
    columnHelper.accessor('severity', {
      header: 'Severity',
      cell: info => {
        const sev = info.getValue();
        let cls = 'bg-surface-container text-on-surface-variant';
        if (sev === 'Medium') cls = 'bg-[#3b82f6]/15 text-[#3b82f6]';
        else if (sev === 'High') cls = 'bg-[#ef4444]/15 text-[#ef4444]';
        return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>{sev}</span>;
      },
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => {
        const stat = info.getValue();
        let cls = 'bg-[#3b82f6]/15 text-[#3b82f6]';
        if (stat === 'In Progress') cls = 'bg-[#3b82f6]/15 text-[#3b82f6]';
        else if (stat === 'Resolved') cls = 'bg-[#10b981]/15 text-[#10b981]';
        return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>{stat}</span>;
      },
    }),
    columnHelper.accessor('created_at', {
      header: 'Created',
      cell: info => <span className="font-mono text-[11px]">{formatWindowTime(info.getValue())}</span>,
    }),
    columnHelper.accessor('assigned_to', {
      header: 'Owner',
      cell: info => <span className="text-[11px]">{info.getValue()}</span>,
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Actions',
      cell: info => {
        const t = info.row.original;
        return (
          <div className="flex gap-2">
            {t.status === 'Open' && (
              <button 
                onClick={() => dispatch(setTicketStatus({ id: t.id, status: 'In Progress' }))}
                className="text-[10px] font-medium text-[#3b82f6] hover:underline"
              >
                Start
              </button>
            )}
            {t.status !== 'Resolved' && (
              <button 
                onClick={() => dispatch(resolveTicket(t.id))}
                className="text-[10px] font-medium text-emerald-500 hover:underline"
              >
                Resolve
              </button>
            )}
          </div>
        );
      },
    }),
  ], [columnHelper, dispatch]);

  const table = useReactTable({
    data: filteredTickets,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // ── Flagged Windows Logic ──────────────────────────────────────────────────
  const flaggedWindows = useMemo(() => {
    if (!autoFlagEnabled) return [];
    const flagged: FlaggedWindow[] = [];
    batchRows.forEach(row => {
      if (row.error_rate > thresholds.error_rate) {
        flagged.push({ window_start: row.window_start, window_type: row.window_type, flagged_metric: 'Error Rate', actual_value: row.error_rate, threshold: thresholds.error_rate, deviation_pct: (row.error_rate - thresholds.error_rate) / thresholds.error_rate });
      }
      if (row.burst_score > thresholds.burst_score) {
        flagged.push({ window_start: row.window_start, window_type: row.window_type, flagged_metric: 'Burst Score', actual_value: row.burst_score, threshold: thresholds.burst_score, deviation_pct: (row.burst_score - thresholds.burst_score) / thresholds.burst_score });
      }
      if (row.failed_auth_rate > thresholds.failed_auth_rate) {
        flagged.push({ window_start: row.window_start, window_type: row.window_type, flagged_metric: 'Failed Auth Rate', actual_value: row.failed_auth_rate, threshold: thresholds.failed_auth_rate, deviation_pct: (row.failed_auth_rate - thresholds.failed_auth_rate) / thresholds.failed_auth_rate });
      }
      if (row.off_hours_ratio > thresholds.off_hours_ratio) {
        flagged.push({ window_start: row.window_start, window_type: row.window_type, flagged_metric: 'Off-Hours Ratio', actual_value: row.off_hours_ratio, threshold: thresholds.off_hours_ratio, deviation_pct: (row.off_hours_ratio - thresholds.off_hours_ratio) / thresholds.off_hours_ratio });
      }
      if (row.traffic_growth_rate > thresholds.traffic_growth_rate) {
        flagged.push({ window_start: row.window_start, window_type: row.window_type, flagged_metric: 'Traffic Growth Rate', actual_value: row.traffic_growth_rate, threshold: thresholds.traffic_growth_rate, deviation_pct: (row.traffic_growth_rate - thresholds.traffic_growth_rate) / thresholds.traffic_growth_rate });
      }
    });
    return flagged.reverse(); // newest first
  }, [batchRows, thresholds, autoFlagEnabled]);

  // ── KPI Calcs ──────────────────────────────────────────────────────────────
  const openCount = tickets.filter(t => t.status === 'Open').length;
  const resolved = tickets.filter(t => t.status === 'Resolved');
  const resolvedThisWeek = resolved.length; // Simplified for mock
  const avgResTimeHours = resolved.length > 0 
    ? resolved.reduce((acc, t) => acc + (new Date(t.resolved_at!).getTime() - new Date(t.created_at).getTime()) / 3600000, 0) / resolved.length 
    : 0;

  return (
    <div className="p-5 space-y-4">
      {/* Header */}
      <h1 className="text-lg font-semibold text-on-surface">Actions & Tickets</h1>

      {/* SECTION 1 — KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Open Tickets" value={openCount.toString()} valueColor={openCount > 0 ? 'text-accent-critical' : ''} />
        <KpiCard label="Resolved (7d)" value={resolvedThisWeek.toString()} />
        <KpiCard label="Avg Resolution Time" value={formatDuration(avgResTimeHours)} />
        <KpiCard label="Flagged Windows" value={flaggedWindows.length.toString()} valueColor={flaggedWindows.length > 0 ? 'text-[#3b82f6]' : ''} />
      </div>

      {/* SECTION 2 — Two Columns */}
      <div className="grid grid-cols-12 gap-4">
        
        {/* Raise a Ticket */}
        <div className="col-span-12 lg:col-span-5 bg-bg-surface border border-border-grid rounded-lg h-fit">
          <div className="p-4 border-b border-border-grid">
            <h2 className="text-sm font-semibold text-on-surface">Raise a Ticket</h2>
          </div>
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div>
              <label className="block text-xs text-on-surface-variant uppercase tracking-wider mb-1.5">Title</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="w-full px-3 py-2 rounded-lg bg-surface-container border border-border-grid text-sm text-on-surface focus:border-primary focus:outline-none placeholder:text-on-surface-variant/50" placeholder="Brief description..." />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-on-surface-variant uppercase tracking-wider mb-1.5">Window Reference</label>
                <select value={windowRef} onChange={e => setWindowRef(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-surface-container border border-border-grid text-sm text-on-surface focus:border-primary focus:outline-none">
                  <option value="">Select...</option>
                  {recentWindows.map(w => (
                    <option key={w.window_start} value={w.window_start}>{formatWindowTime(w.window_start)} ({w.window_type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant uppercase tracking-wider mb-1.5">Affected Metric</label>
                <select value={metric} onChange={e => setMetric(e.target.value as AffectedMetric)} className="w-full px-3 py-2 rounded-lg bg-surface-container border border-border-grid text-sm text-on-surface focus:border-primary focus:outline-none">
                  {['Error Rate', 'Burst Score', 'Failed Auth Rate', 'Off-Hours Ratio', 'Traffic Growth Rate', 'Other'].map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-on-surface-variant uppercase tracking-wider mb-1.5">Severity</label>
              <div className="flex gap-2">
                {(['Low', 'Medium', 'High'] as const).map(s => (
                  <button 
                    key={s} type="button" 
                    onClick={() => setSeverity(s)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                      severity === s 
                        ? s === 'Low' ? 'bg-surface-container border-on-surface-variant text-on-surface' : s === 'Medium' ? 'bg-[#3b82f6]/20 border-[#3b82f6] text-[#3b82f6]' : 'bg-[#ef4444]/20 border-[#ef4444] text-[#ef4444]'
                        : 'bg-transparent border-border-grid text-on-surface-variant hover:border-on-surface-variant/50'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-on-surface-variant uppercase tracking-wider mb-1.5">Description</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-lg bg-surface-container border border-border-grid text-sm text-on-surface focus:border-primary focus:outline-none placeholder:text-on-surface-variant/50" placeholder="Details..." />
            </div>

            <div>
              <label className="block text-xs text-on-surface-variant uppercase tracking-wider mb-1.5">Assigned To</label>
              <input type="text" value={assignedTo} onChange={e => setAssignedTo(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-surface-container border border-border-grid text-sm text-on-surface focus:border-primary focus:outline-none" placeholder="Email or team..." />
            </div>

            <button type="submit" className="w-full py-2 bg-primary text-on-primary text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity">
              Create Ticket
            </button>
          </form>
        </div>

        {/* Ticket Log */}
        <div className="col-span-12 lg:col-span-7 bg-bg-surface border border-border-grid rounded-lg h-fit">
          <div className="p-4 border-b border-border-grid flex justify-between items-center">
            <h2 className="text-sm font-semibold text-on-surface">Ticket Log</h2>
            <div className="flex gap-3">
              <select value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)} className="bg-surface-container text-xs text-on-surface rounded border border-border-grid px-2 py-1 outline-none focus:border-primary">
                <option value="All">All Severities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-surface-container text-xs text-on-surface rounded border border-border-grid px-2 py-1 outline-none focus:border-primary">
                <option value="All">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto min-h-[300px]">
            <table className="w-full text-left border-collapse">
              <thead>
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th key={header.id} className="bg-surface-container px-4 py-2.5 text-xs font-medium text-on-surface-variant uppercase tracking-wider cursor-pointer hover:bg-surface-container/80 transition-colors" onClick={header.column.getToggleSortingHandler()}>
                        <div className="flex items-center gap-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {{ asc: ' ▲', desc: ' ▼' }[header.column.getIsSorted() as string] ?? null}
                        </div>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="border-b border-border-grid hover:bg-surface-container/50 transition-colors last:border-0">
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="px-4 py-2.5 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
                {table.getRowModel().rows.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="px-4 py-8 text-center text-on-surface-variant text-sm">
                      No tickets found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 3 — Flagged Windows */}
      <div className="bg-bg-surface border border-border-grid rounded-lg">
        <div className="p-4 border-b border-border-grid">
          <h2 className="text-sm font-semibold text-on-surface">Flagged Windows</h2>
        </div>
        {!autoFlagEnabled ? (
          <div className="p-8 text-center text-on-surface-variant text-sm">
            Enable <strong>Auto-flag windows</strong> in the sidebar to detect anomalous windows automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="bg-surface-container px-4 py-2 text-xs font-medium text-on-surface-variant uppercase tracking-wider">Window Start</th>
                  <th className="bg-surface-container px-4 py-2 text-xs font-medium text-on-surface-variant uppercase tracking-wider">Type</th>
                  <th className="bg-surface-container px-4 py-2 text-xs font-medium text-on-surface-variant uppercase tracking-wider">Metric</th>
                  <th className="bg-surface-container px-4 py-2 text-xs font-medium text-on-surface-variant uppercase tracking-wider">Actual</th>
                  <th className="bg-surface-container px-4 py-2 text-xs font-medium text-on-surface-variant uppercase tracking-wider">Threshold</th>
                  <th className="bg-surface-container px-4 py-2 text-xs font-medium text-on-surface-variant uppercase tracking-wider">Deviation</th>
                  <th className="bg-surface-container px-4 py-2 text-xs font-medium text-on-surface-variant uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody>
                {flaggedWindows.map((fw, i) => (
                  <tr key={`${fw.window_start}-${fw.flagged_metric}-${i}`} className="border-b border-border-grid hover:bg-surface-container/50">
                    <td className="px-4 py-2.5 font-mono text-[11px]">{formatWindowTime(fw.window_start)}</td>
                    <td className="px-4 py-2.5 text-[11px] uppercase">{fw.window_type}</td>
                    <td className="px-4 py-2.5 text-[11px] font-medium">{fw.flagged_metric}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-accent-critical">{typeof fw.actual_value === 'number' ? fw.actual_value.toFixed(4) : fw.actual_value}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-on-surface-variant">{fw.threshold.toFixed(4)}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-accent-critical">+{formatPercent(fw.deviation_pct)}</td>
                    <td className="px-4 py-2.5">
                      <button 
                        onClick={() => {
                          setWindowRef(fw.window_start);
                          setMetric(fw.flagged_metric as AffectedMetric);
                          setSeverity(fw.deviation_pct > 0.5 ? 'High' : 'Medium');
                          setTitle(`Anomaly in ${fw.flagged_metric}`);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-2 py-1 bg-surface-container hover:bg-surface-container/80 text-[10px] font-medium text-on-surface rounded border border-border-grid"
                      >
                        Raise Ticket
                      </button>
                    </td>
                  </tr>
                ))}
                {flaggedWindows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-on-surface-variant text-sm">
                      No anomalies detected with current thresholds.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

function KpiCard({ label, value, valueColor = 'text-on-surface' }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="bg-bg-surface border border-border-grid rounded-lg p-4 hover:border-on-surface-variant/30 transition-colors cursor-default">
      <span className="text-xs uppercase tracking-wider font-medium text-on-surface-variant">{label}</span>
      <div className="mt-3">
        <span className={`font-mono text-2xl font-semibold ${valueColor}`}>{value}</span>
      </div>
      <div className="w-full h-px bg-border-grid mt-3" />
    </div>
  );
}
