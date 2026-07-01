'use client';

import { useMemo } from 'react';
import { useAppSelector, useAppDispatch } from '../redux/hooks';
import { refreshData } from '../redux/batchSlice';
import { formatNumber, formatPercent, getGrowthColor, formatWindowTime } from '../utils/formatTimestamp';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  createColumnHelper, flexRender, getCoreRowModel, useReactTable
} from '@tanstack/react-table';
import { BatchStatisticsRow } from '../types';

export default function CommandCentrePage() {
  const dispatch = useAppDispatch();
  const selectedWindowType = useAppSelector(s => s.system.selectedWindowType);
  const batchRows = useAppSelector(s => s.batch.rows);

  const filtered = useMemo(() => batchRows.filter(r => r.window_type === selectedWindowType), [batchRows, selectedWindowType]);
  const latestRow = filtered.length > 0 ? filtered[filtered.length - 1] : null;

  // Chart data (last 24 rows)
  const chartData = useMemo(() => filtered.slice(-24), [filtered]);
  const meanRequestCount = useMemo(() => {
    if (chartData.length === 0) return 0;
    const sum = chartData.reduce((acc, row) => acc + row.request_count, 0);
    return sum / chartData.length;
  }, [chartData]);

  // Table data (1 latest row per window type)
  const tableData = useMemo(() => {
    const getLatest = (wt: string) => {
      const wFiltered = batchRows.filter(r => r.window_type === wt);
      return wFiltered[wFiltered.length - 1];
    };
    return [getLatest('5min'), getLatest('hourly'), getLatest('daily')].filter(Boolean) as BatchStatisticsRow[];
  }, [batchRows]);

  const columnHelper = createColumnHelper<BatchStatisticsRow>();
  const columns = useMemo(() => [
    columnHelper.accessor('window_type', {
      header: 'Window Type',
      cell: info => <span className="uppercase">{info.getValue()}</span>,
    }),
    columnHelper.accessor('window_start', {
      header: 'Window Start',
      cell: info => <span className="font-mono text-[11px]">{formatWindowTime(info.getValue())}</span>,
    }),
    columnHelper.accessor('request_count', {
      header: 'Request Count',
      cell: info => <span className="font-mono text-[11px]">{formatNumber(info.getValue())}</span>,
    }),
    columnHelper.accessor('error_rate', {
      header: 'Error Rate',
      cell: info => {
        const val = info.getValue();
        return (
          <span className={`font-mono text-[11px] ${val > 0.1 ? 'text-[#ef4444]' : 'text-[#111827]'}`}>
            {formatPercent(val)}
          </span>
        );
      },
    }),
    columnHelper.accessor('burst_score', {
      header: 'Burst Score',
      cell: info => {
        const val = info.getValue();
        let color = 'text-[#111827]';
        if (val > 3.0) color = 'text-[#ef4444]';
        else if (val > 2.0) color = 'text-[#3b82f6]';
        return <span className={`font-mono text-[11px] ${color}`}>{val.toFixed(2)}</span>;
      },
    }),
    columnHelper.accessor('traffic_growth_rate', {
      header: 'Traffic Growth',
      cell: info => {
        const val = info.getValue();
        const color = val > 0 ? 'text-[#10b981]' : val < 0 ? 'text-[#ef4444]' : 'text-[#111827]';
        return <span className={`font-mono text-[11px] ${color}`}>{formatPercent(val, true)}</span>;
      },
    }),
    columnHelper.accessor('dominant_endpoint', {
      header: 'Dominant Endpoint',
      cell: info => <span className="font-mono text-[11px]">{info.getValue()}</span>,
    }),
  ], [columnHelper]);

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (!latestRow) return null;

  return (
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-lg font-semibold text-[#111827]">Analysis & Command Centre</h1>
        <button
          onClick={() => dispatch(refreshData())}
          className="px-4 py-2 bg-surface-container hover:bg-surface-container/80 text-on-surface text-sm font-medium rounded-lg transition-colors border border-border-grid"
        >
          Refresh Data
        </button>
      </div>

      {/* SECTION 1 — KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard label="Total Requests" value={formatNumber(latestRow.request_count)} />
        <KpiCard label="Request Rate" value={`${latestRow.request_rate_per_sec.toLocaleString()}/s`} />
        <KpiCard 
          label="Error Rate" 
          value={formatPercent(latestRow.error_rate)} 
          valueColor={latestRow.error_rate > 0.1 ? 'text-[#ef4444]' : 'text-[#111827]'} 
        />
        <KpiCard 
          label="Burst Score" 
          value={latestRow.burst_score.toFixed(2)} 
          valueColor={latestRow.burst_score > 3.0 ? 'text-[#ef4444]' : latestRow.burst_score > 2.0 ? 'text-[#3b82f6]' : 'text-[#111827]'} 
        />
        <KpiCard label="Unique Endpoints" value={latestRow.unique_endpoint_count.toString()} />
        <KpiCard 
          label="Traffic Growth" 
          value={formatPercent(latestRow.traffic_growth_rate, true)} 
          valueColor={latestRow.traffic_growth_rate > 0 ? 'text-[#10b981]' : latestRow.traffic_growth_rate < 0 ? 'text-[#ef4444]' : 'text-[#111827]'} 
        />
      </div>

      {/* SECTION 2 — Two Column Layout */}
      <div className="grid grid-cols-12 gap-4">
        {/* Left Column */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          {/* Status Code Split */}
          <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg">
            <div className="p-4 flex justify-between items-center border-b border-[#e5e7eb]">
              <h2 className="text-sm font-semibold text-[#111827]">Status Code Split</h2>
            </div>
            <div className="p-4 space-y-4">
              <StatusBar label="2xx Success" count={latestRow.status_2xx_count} total={latestRow.request_count} colorClass="bg-[#10b981]" />
              <StatusBar label="3xx Redirection" count={latestRow.status_3xx_count} total={latestRow.request_count} colorClass="bg-[#64748b]" />
              <StatusBar label="4xx Client Error" count={latestRow.status_4xx_count} total={latestRow.request_count} colorClass="bg-[#6b7280]" />
              <StatusBar label="5xx Server Error" count={latestRow.status_5xx_count} total={latestRow.request_count} colorClass="bg-[#ef4444]" />
            </div>
          </div>

          {/* Security Metrics */}
          <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg">
            <div className="p-4 flex justify-between items-center border-b border-[#e5e7eb]">
              <h2 className="text-sm font-semibold text-[#111827]">Security Metrics</h2>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-[#374151]">Failed Auth</span>
                <div className="flex gap-2 items-baseline">
                  <span className="font-mono text-sm text-[#374151]">{formatNumber(latestRow.failed_auth_count)}</span>
                  <span className="font-mono text-[10px] text-[#6b7280]">({formatPercent(latestRow.failed_auth_count / latestRow.request_count)})</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-[#374151]">Gateway Blocks</span>
                <div className="flex gap-2 items-baseline">
                  <span className="font-mono text-sm text-[#374151]">{formatNumber(latestRow.gateway_block_count)}</span>
                  <span className="font-mono text-[10px] text-[#6b7280]">({formatPercent(latestRow.gateway_block_count / latestRow.request_count)})</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-[#374151]">Authz Failures</span>
                <div className="flex gap-2 items-baseline">
                  <span className="font-mono text-sm text-[#374151]">{formatNumber(latestRow.authz_failure_count)}</span>
                  <span className="font-mono text-[10px] text-[#6b7280]">({formatPercent(latestRow.authz_failure_count / latestRow.request_count)})</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Chart */}
        <div className="col-span-12 lg:col-span-8">
          <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg h-full min-h-[300px] flex flex-col">
            <div className="p-4 flex justify-between items-center border-b border-[#e5e7eb]">
              <h2 className="text-sm font-semibold text-[#111827]">Request Volume</h2>
            </div>
            <div className="p-4 flex-1 bg-[#ffffff]">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" vertical={false} />
                  <XAxis 
                    dataKey="window_start" 
                    stroke="#6b7280" 
                    fontSize={10} 
                    fontFamily="monospace" 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => {
                      const d = new Date(val);
                      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
                    }}
                  />
                  <YAxis 
                    stroke="#6b7280" 
                    fontSize={10} 
                    fontFamily="monospace" 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => {
                      if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
                      return val;
                    }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: '0.5rem', fontSize: '11px', fontFamily: 'monospace' }}
                    itemStyle={{ color: '#111827' }}
                    labelFormatter={(label) => formatWindowTime(label as string)}
                    formatter={(val: number) => [val, 'request_count']}
                  />
                  <ReferenceLine y={meanRequestCount} stroke="#6b7280" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: 'avg', fill: '#6b7280', fontSize: 10 }} />
                  <Line type="monotone" dataKey="request_count" stroke="#10b981" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3 — Bottom Table */}
      <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg">
        <div className="p-4 border-b border-[#e5e7eb]">
          <h2 className="text-sm font-semibold text-[#111827]">Latest Batch Summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id} className="bg-surface-container px-4 py-2.5 text-xs font-medium text-[#6b7280] uppercase tracking-wider">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id} className="border-b border-[#e5e7eb] hover:bg-[#f9fafb] transition-colors last:border-0 text-[#111827]">
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="px-4 py-2.5 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

function KpiCard({ label, value, valueColor = 'text-[#111827]' }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg p-4 cursor-default">
      <span className="text-xs uppercase tracking-wider font-medium text-[#6b7280]">{label}</span>
      <div className="mt-3">
        <span className={`font-mono text-2xl font-semibold ${valueColor}`}>{value}</span>
      </div>
      <div className="w-full h-px bg-[#e5e7eb] mt-3" />
    </div>
  );
}

function StatusBar({ label, count, total, colorClass }: { label: string; count: number; total: number; colorClass: string }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between items-end mb-1.5">
        <span className="text-xs text-[#374151]">{label}</span>
        <div className="flex gap-2 items-baseline">
          <span className="font-mono text-xs text-[#374151]">{formatNumber(count)}</span>
          <span className="font-mono text-[10px] text-[#6b7280]">{pct.toFixed(1)}%</span>
        </div>
      </div>
      <div className="h-1.5 w-full bg-[#f3f4f6] rounded-full overflow-hidden">
        <div className={`h-full ${colorClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
