'use client';

import { useMemo } from 'react';
import { useAppSelector } from '../../redux/hooks';
import { formatNumber, formatPercent, formatChartTime, formatWindowTime } from '../../utils/formatTimestamp';
import {
  ComposedChart, LineChart, BarChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell
} from 'recharts';
import {
  createColumnHelper, flexRender, getCoreRowModel, useReactTable
} from '@tanstack/react-table';
import { BatchStatisticsRow } from '../../types';

export default function TrafficAnalysisPage() {
  const selectedWindowType = useAppSelector(s => s.system.selectedWindowType);
  const batchRows = useAppSelector(s => s.batch.rows);

  const filtered = useMemo(() => batchRows.filter(r => r.window_type === selectedWindowType), [batchRows, selectedWindowType]);
  const latestRow = filtered.length > 0 ? filtered[filtered.length - 1] : null;

  const chartData = useMemo(() => filtered.slice(-48), [filtered]);
  const shortChartData = useMemo(() => filtered.slice(-24), [filtered]);

  // Table setup
  const tableData = useMemo(() => filtered.slice(-10).reverse(), [filtered]);
  const columnHelper = createColumnHelper<BatchStatisticsRow>();
  const columns = useMemo(() => [
    columnHelper.accessor('window_start', {
      header: 'Window',
      cell: info => <span className="font-mono text-[13px] whitespace-nowrap text-[#111827]">{formatWindowTime(info.getValue())}</span>,
    }),
    columnHelper.accessor('hour_of_day', {
      header: 'Hour',
      cell: info => <span className="font-mono text-[13px] text-[#111827]">{info.getValue()}:00</span>,
    }),
    columnHelper.accessor('day_of_week', {
      header: 'Day',
      cell: info => <span className="text-[13px] text-[#111827]">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][info.getValue()]}</span>,
    }),
    columnHelper.accessor('is_weekend', {
      header: 'Weekend',
      cell: info => info.getValue() === 1 
        ? <span className="px-2 py-0.5 rounded-full bg-[#10b981]/10 text-[#10b981] text-[11px] font-medium">Yes</span>
        : <span className="px-2 py-0.5 rounded-full bg-[#f3f4f6] text-[#6b7280] text-[11px] font-medium">No</span>,
    }),
    columnHelper.accessor('is_business_hours', {
      header: 'Biz Hours',
      cell: info => info.getValue() === 1 
        ? <span className="px-2 py-0.5 rounded-full bg-[#10b981]/10 text-[#10b981] text-[11px] font-medium">Yes</span>
        : <span className="px-2 py-0.5 rounded-full bg-[#f3f4f6] text-[#6b7280] text-[11px] font-medium">No</span>,
    }),
    columnHelper.accessor('off_hours_ratio', {
      header: 'Off-Hours',
      cell: info => <span className="font-mono text-[13px] text-[#111827]">{formatPercent(info.getValue())}</span>,
    }),
  ], [columnHelper]);

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (!latestRow) return null;

  const methodData = [
    { name: 'GET', val: latestRow.method_get_ratio },
    { name: 'POST', val: latestRow.method_post_ratio },
    { name: 'PUT', val: latestRow.method_put_ratio },
    { name: 'DELETE', val: latestRow.method_delete_ratio },
    { name: 'PATCH', val: latestRow.method_patch_ratio },
  ];

  return (
    <div className="p-5 space-y-4" style={{ fontFamily: 'Inter, sans-serif' }}>
      
      {/* SECTION 1 — KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard label="Peak RPS" value={`${latestRow.peak_rps.toFixed(2)}/s`} />
        <KpiCard label="Mean RPS" value={`${latestRow.mean_rps.toFixed(2)}/s`} />
        <KpiCard 
          label="Burst Score" 
          value={latestRow.burst_score.toFixed(2)} 
          valueColor={latestRow.burst_score > 3.0 ? 'text-[#ef4444]' : latestRow.burst_score > 2.0 ? 'text-[#3b82f6]' : 'text-[#111827]'}
        />
        <KpiCard label="Off-Hours Ratio" value={formatPercent(latestRow.off_hours_ratio)} />
        <KpiCard 
          label="Traffic Growth" 
          value={formatPercent(latestRow.traffic_growth_rate, true)}
          valueColor={latestRow.traffic_growth_rate > 0 ? 'text-[#10b981]' : latestRow.traffic_growth_rate < 0 ? 'text-[#ef4444]' : 'text-[#111827]'} 
        />
      </div>

      {/* SECTION 2 — Full Width Combo Chart */}
      <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg">
        <div className="p-4 border-b border-[#e5e7eb]">
          <h2 className="text-sm font-semibold text-[#111827]">Request Count & Burst Profile</h2>
        </div>
        <div className="p-4 h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 20, right: 0, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="window_start" stroke="#6b7280" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(val) => formatChartTime(val, selectedWindowType)} />
              <YAxis yAxisId="left" stroke="#6b7280" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(1)}k` : v} />
              <YAxis yAxisId="right" orientation="right" stroke="#6b7280" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} domain={[0, 'auto']} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: '0.5rem', fontSize: '11px', fontFamily: 'monospace' }}
                itemStyle={{ color: '#111827' }}
                labelFormatter={(l) => formatWindowTime(l as string)}
              />
              <Bar yAxisId="left" dataKey="request_count" name="Request Count" fill="#1f2937" radius={[2, 2, 0, 0]} />
              <Bar yAxisId="right" dataKey="burst_score" name="Burst Score" fill="#3b82f6" fillOpacity={0.6} radius={[2, 2, 0, 0]} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SECTION 3 — Side by Side Charts */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-6 bg-[#ffffff] border border-[#e5e7eb] rounded-lg h-[300px] flex flex-col">
          <div className="p-4 border-b border-[#e5e7eb]">
            <h2 className="text-sm font-semibold text-[#111827]">Traffic Growth Rate</h2>
          </div>
          <div className="p-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shortChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="window_start" stroke="#6b7280" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(val) => formatChartTime(val, selectedWindowType)} />
                <YAxis stroke="#6b7280" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(v) => `${(v*100).toFixed(0)}%`} />
                <ReferenceLine y={0} stroke="#e5e7eb" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: '0.5rem', fontSize: '11px', fontFamily: 'monospace' }}
                  labelFormatter={(l) => formatWindowTime(l as string)}
                  formatter={(v: number) => formatPercent(v, true)}
                />
                <Bar dataKey="traffic_growth_rate" radius={[2, 2, 0, 0]}>
                  {shortChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.traffic_growth_rate > 0 ? '#10b981' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6 bg-[#ffffff] border border-[#e5e7eb] rounded-lg h-[300px] flex flex-col">
          <div className="p-4 border-b border-[#e5e7eb]">
            <h2 className="text-sm font-semibold text-[#111827]">Burst Score Trend</h2>
          </div>
          <div className="p-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={shortChartData} margin={{ top: 10, right: 30, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="window_start" stroke="#6b7280" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(val) => formatChartTime(val, selectedWindowType)} />
                <YAxis stroke="#6b7280" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: '0.5rem', fontSize: '11px', fontFamily: 'monospace' }}
                  itemStyle={{ color: '#111827' }}
                  labelFormatter={(l) => formatWindowTime(l as string)}
                />
                <ReferenceLine y={2.0} stroke="#3b82f6" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: 'Warning', fill: '#3b82f6', fontSize: 10 }} />
                <ReferenceLine y={3.0} stroke="#ef4444" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: 'Critical', fill: '#ef4444', fontSize: 10 }} />
                <Line type="stepAfter" dataKey="burst_score" name="Burst Score" stroke="#1f2937" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 4 — Bottom tables/charts */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-4 bg-[#ffffff] border border-[#e5e7eb] rounded-lg">
          <div className="p-4 border-b border-[#e5e7eb]">
            <h2 className="text-sm font-semibold text-[#111827]">HTTP Method Distribution</h2>
          </div>
          <div className="p-4 space-y-4">
            {methodData.map(m => (
              <div key={m.name}>
                <div className="flex justify-between items-end mb-1.5">
                  <span className="text-xs font-semibold text-[#111827]">{m.name}</span>
                  <span className="font-mono text-[10px] text-[#6b7280]">{formatPercent(m.val)}</span>
                </div>
                <div className="h-2 w-full bg-[#f3f4f6] rounded-full overflow-hidden">
                  <div className="h-full bg-[#1f2937]" style={{ width: `${m.val * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8 bg-[#ffffff] border border-[#e5e7eb] rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#e5e7eb]">
            <h2 className="text-sm font-semibold text-[#111827]">Temporal Summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th key={header.id} className="px-4 py-2.5 text-[11px] font-semibold text-[#6b7280] uppercase tracking-wider">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="border-b border-[#e5e7eb] hover:bg-[#f9fafb] transition-colors last:border-0">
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

    </div>
  );
}

function KpiCard({ label, value, valueColor = 'text-[#111827]' }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg p-4 cursor-default">
      <span className="text-[11px] uppercase tracking-wider font-semibold text-[#6b7280]">{label}</span>
      <div className="mt-3">
        <span className={`font-mono text-2xl font-bold ${valueColor}`}>{value}</span>
      </div>
      <div className="w-full h-px bg-[#e5e7eb] mt-3" />
    </div>
  );
}
