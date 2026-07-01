'use client';

import { useState, useMemo, useEffect } from 'react';
import { useAppSelector } from '../../redux/hooks';
import { formatNumber, formatWindowTime, formatPercent } from '../../utils/formatTimestamp';
import {
  createColumnHelper, flexRender, getCoreRowModel, getSortedRowModel, getPaginationRowModel, useReactTable
} from '@tanstack/react-table';
import { BatchStatisticsRow, WindowType } from '../../types';
import { ChevronDown, ChevronUp, Download, Columns, ArrowRight } from 'lucide-react';

export default function ScaledDownDataPage() {
  const globalWindowType = useAppSelector(s => s.system.selectedWindowType);
  const batchRows = useAppSelector(s => s.batch.rows);
  
  const [filterType, setFilterType] = useState<WindowType | 'all'>(globalWindowType);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareA, setCompareA] = useState<string>('');
  const [compareB, setCompareB] = useState<string>('');

  const [progress, setProgress] = useState(0);
  useEffect(() => {
    // animate progress bar on mount
    const timer = setTimeout(() => setProgress(100), 100);
    return () => clearTimeout(timer);
  }, []);

  // ── Filtered Rows ──────────────────────────────────────────────────────────
  const filteredRows = useMemo(() => {
    let res = batchRows;
    if (filterType !== 'all') res = res.filter(r => r.window_type === filterType);
    return [...res].reverse(); // newest first
  }, [batchRows, filterType]);

  const latestRow = filteredRows[0];

  // ── Compare Panel Logic ────────────────────────────────────────────────────
  const compareOptions = useMemo(() => {
    return batchRows.filter(r => r.window_type === globalWindowType).reverse();
  }, [batchRows, globalWindowType]);

  const rowA = useMemo(() => compareOptions.find(r => r.window_start === compareA), [compareA, compareOptions]);
  const rowB = useMemo(() => compareOptions.find(r => r.window_start === compareB), [compareB, compareOptions]);

  // ── Table Setup ────────────────────────────────────────────────────────────
  const columnHelper = createColumnHelper<BatchStatisticsRow>();
  const columns = useMemo(() => [
    columnHelper.accessor('window_start', {
      header: 'Window Start',
      cell: info => <span className="font-mono text-[13px] whitespace-nowrap text-[#111827]">{formatWindowTime(info.getValue())}</span>,
    }),
    columnHelper.accessor('window_type', {
      header: 'Type',
      cell: info => <span className="uppercase text-[13px] text-[#111827]">{info.getValue()}</span>,
    }),
    columnHelper.accessor('request_count', {
      header: 'Requests',
      cell: info => <span className="font-mono text-[13px] text-[#111827]">{formatNumber(info.getValue())}</span>,
    }),
    columnHelper.accessor('error_rate', {
      header: 'Error Rate',
      cell: info => <span className={`font-mono text-[13px] ${info.getValue() > 0.1 ? 'text-[#ef4444]' : 'text-[#111827]'}`}>{formatPercent(info.getValue())}</span>,
    }),
    columnHelper.accessor('burst_score', {
      header: 'Burst Score',
      cell: info => <span className="font-mono text-[13px] text-[#111827]">{info.getValue().toFixed(2)}</span>,
    }),
    columnHelper.accessor('failed_auth_rate', {
      header: 'Failed Auth',
      cell: info => <span className="font-mono text-[13px] text-[#111827]">{formatPercent(info.getValue())}</span>,
    }),
    columnHelper.accessor('off_hours_ratio', {
      header: 'Off-Hours',
      cell: info => <span className="font-mono text-[13px] text-[#111827]">{formatPercent(info.getValue())}</span>,
    }),
    columnHelper.accessor('traffic_growth_rate', {
      header: 'Growth',
      cell: info => <span className={`font-mono text-[13px] ${info.getValue() > 0 ? 'text-[#10b981]' : info.getValue() < 0 ? 'text-[#ef4444]' : 'text-[#111827]'}`}>{formatPercent(info.getValue(), true)}</span>,
    }),
    columnHelper.accessor('avg_latency_ms', {
      header: 'Avg Latency',
      cell: info => <span className="font-mono text-[13px] text-[#111827]">{info.getValue().toFixed(1)}ms</span>,
    }),
    columnHelper.accessor('dominant_endpoint', {
      header: 'Top Endpoint',
      cell: info => <span className="font-mono text-[13px] truncate max-w-[150px] inline-block text-[#111827]" title={info.getValue()}>{info.getValue()}</span>,
    }),
  ], [columnHelper]);

  const table = useReactTable({
    data: filteredRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 15 },
    },
  });

  const downloadCsv = () => {
    alert('Exporting full CSV (104 columns)');
  };

  return (
    <div className="p-5 space-y-4" style={{ fontFamily: 'Inter, sans-serif' }}>
      
      {/* SECTION 1 — Data Reduction Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_200px_1fr] gap-4 items-center">
        
        {/* Card 1: Raw */}
        <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg p-5">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#6b7280]">RAW TELEMETRY</span>
          <div className="mt-2 text-4xl font-bold text-[#111827]">14.7 PB</div>
          <div className="text-sm font-medium text-[#6b7280] mt-1">total logs on disk</div>
          <div className="mt-4 space-y-1">
            <div className="text-[13px] text-[#111827]">2,847,392,041 records</div>
            <div className="text-[13px] text-[#111827]">13 columns per record</div>
          </div>
        </div>

        {/* Card 2: Pipeline Arrow */}
        <div className="flex flex-col items-center justify-center text-center p-4">
          <ArrowRight size={32} className="text-[#6b7280] mb-2" />
          <div className="text-[13px] font-semibold text-[#111827]">Batch Pipeline</div>
          <div className="text-[11px] text-[#6b7280] mt-1">104 features computed</div>
          <div className="text-[11px] font-medium text-[#10b981] mt-1">99.997% size reduction</div>
          
          <div className="w-full h-1.5 bg-[#f3f4f6] rounded-full mt-3 overflow-hidden">
            <div 
              className="h-full bg-[#10b981]" 
              style={{ width: `${progress}%`, transition: 'width 1.5s ease-in' }} 
            />
          </div>
        </div>

        {/* Card 3: Scaled */}
        <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg p-5">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#6b7280]">SCALED DOWN DATA</span>
          <div className="mt-2 text-4xl font-bold text-[#111827]">1.2 GB</div>
          <div className="text-sm font-medium text-[#6b7280] mt-1">batch output on disk</div>
          <div className="mt-4 space-y-1">
            <div className="text-[13px] text-[#111827]">{batchRows.length} windows processed</div>
            <div className="text-[13px] text-[#111827]">104 features per window</div>
          </div>
        </div>
      </div>

      {/* Thin Stat Bar */}
      <div className="text-[12px] text-[#6b7280] px-1">
        Showing window type: {globalWindowType.toUpperCase()} · Latest window: {latestRow ? formatWindowTime(latestRow.window_start) : '—'} · Feature columns: 104
      </div>

      {/* SECTION 2 — Compare Panel */}
      <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg">
        <button 
          onClick={() => setCompareOpen(!compareOpen)}
          className="w-full p-4 flex justify-between items-center hover:bg-[#f9fafb] transition-colors text-[#111827]"
        >
          <h2 className="text-sm font-semibold">Compare Windows ({globalWindowType})</h2>
          {compareOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        
        {compareOpen && (
          <div className="p-4 border-t border-[#e5e7eb]">
            <div className="grid grid-cols-2 gap-6">
              {/* Left Select */}
              <div>
                <label className="block text-[11px] text-[#6b7280] uppercase tracking-wider mb-2">Window A</label>
                <select 
                  className="w-full bg-[#f9fafb] border border-[#e5e7eb] text-[13px] text-[#111827] rounded-lg p-2 outline-none"
                  value={compareA}
                  onChange={e => setCompareA(e.target.value)}
                >
                  <option value="">Select window...</option>
                  {compareOptions.map(r => (
                    <option key={r.window_start} value={r.window_start}>{formatWindowTime(r.window_start)}</option>
                  ))}
                </select>
              </div>
              {/* Right Select */}
              <div>
                <label className="block text-[11px] text-[#6b7280] uppercase tracking-wider mb-2">Window B</label>
                <select 
                  className="w-full bg-[#f9fafb] border border-[#e5e7eb] text-[13px] text-[#111827] rounded-lg p-2 outline-none"
                  value={compareB}
                  onChange={e => setCompareB(e.target.value)}
                >
                  <option value="">Select window...</option>
                  {compareOptions.map(r => (
                    <option key={r.window_start} value={r.window_start}>{formatWindowTime(r.window_start)}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Compare Results */}
            {rowA && rowB && (
              <div className="mt-6 grid grid-cols-3 gap-4">
                <CompareMetric label="Requests" valA={rowA.request_count} valB={rowB.request_count} formatter={formatNumber} invertColor={false} />
                <CompareMetric label="Error Rate" valA={rowA.error_rate} valB={rowB.error_rate} formatter={formatPercent} invertColor={true} />
                <CompareMetric label="Burst Score" valA={rowA.burst_score} valB={rowB.burst_score} formatter={(v) => v.toFixed(2)} invertColor={true} />
                <CompareMetric label="Avg Latency (ms)" valA={rowA.avg_latency_ms} valB={rowB.avg_latency_ms} formatter={(v) => v.toFixed(1)} invertColor={true} />
                <CompareMetric label="Failed Auth Rate" valA={rowA.failed_auth_rate} valB={rowB.failed_auth_rate} formatter={formatPercent} invertColor={true} />
                <CompareMetric label="Traffic Growth" valA={rowA.traffic_growth_rate} valB={rowB.traffic_growth_rate} formatter={(v) => formatPercent(v, true)} invertColor={false} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 3 — Full Feature Table */}
      <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg">
        <div className="p-4 border-b border-[#e5e7eb] flex flex-wrap justify-between items-center gap-4">
          <div className="flex gap-2">
            {(['all', '5min', 'hourly', 'daily'] as const).map(type => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 text-[13px] font-medium rounded-md transition-colors ${filterType === type ? 'bg-[#111827] text-white' : 'bg-[#f3f4f6] text-[#6b7280] hover:text-[#111827]'}`}
              >
                {type === 'all' ? 'All Windows' : type}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="flex items-center gap-2 px-3 py-1.5 bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#111827] text-[13px] font-medium rounded-md border border-[#e5e7eb] transition-colors">
              <Columns size={14} /> Columns
            </button>
            <button onClick={downloadCsv} className="flex items-center gap-2 px-3 py-1.5 bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#111827] text-[13px] font-medium rounded-md border border-[#e5e7eb] transition-colors">
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id} className="px-4 py-2.5 text-[11px] font-semibold text-[#6b7280] uppercase cursor-pointer select-none hover:bg-[#f9fafb] transition-colors" style={{ letterSpacing: '0.05em' }} onClick={header.column.getToggleSortingHandler()}>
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
                <tr key={row.id} className="border-b border-[#e5e7eb] hover:bg-[#f9fafb] transition-colors">
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="px-4 py-2.5 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              {table.getRowModel().rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-[#6b7280] text-[13px]">
                    No data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="p-4 border-t border-[#e5e7eb] flex justify-between items-center">
          <span className="text-[13px] text-[#6b7280]">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-1.5 bg-[#f3f4f6] disabled:opacity-50 text-[#111827] text-[13px] font-medium rounded-md border border-[#e5e7eb] transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-3 py-1.5 bg-[#f3f4f6] disabled:opacity-50 text-[#111827] text-[13px] font-medium rounded-md border border-[#e5e7eb] transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CompareMetric({ label, valA, valB, formatter, invertColor }: { label: string; valA: number; valB: number; formatter: (v: number) => string, invertColor: boolean }) {
  const diff = valB - valA;
  const isBetter = invertColor ? diff <= 0 : diff >= 0;
  const color = diff === 0 ? 'text-[#6b7280]' : isBetter ? 'text-[#10b981]' : 'text-[#ef4444]';
  const arrow = diff === 0 ? '' : diff > 0 ? '▲' : '▼';

  return (
    <div className="p-3 bg-[#f9fafb] rounded-lg flex flex-col justify-between">
      <span className="text-[11px] text-[#6b7280]">{label}</span>
      <div className="mt-1 flex items-end justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[13px] line-through opacity-50 text-[#6b7280]">{formatter(valA)}</span>
          <span className="font-mono text-[13px] font-semibold text-[#111827]">{formatter(valB)}</span>
        </div>
        <span className={`font-mono text-[13px] font-semibold ${color}`}>
          {arrow} {diff > 0 ? '+' : ''}{formatter(diff)}
        </span>
      </div>
    </div>
  );
}
