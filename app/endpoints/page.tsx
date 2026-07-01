'use client';

import { useMemo, useState } from 'react';
import { useAppSelector } from '../../redux/hooks';
import { formatNumber, formatPercent, formatChartTime, formatWindowTime, truncate } from '../../utils/formatTimestamp';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend
} from 'recharts';
import {
  createColumnHelper, flexRender, getCoreRowModel, getSortedRowModel, useReactTable
} from '@tanstack/react-table';

// Simple SVG sparkline component
function Sparkline({ data }: { data: number[] }) {
  if (!data || data.length === 0) return <span className="text-on-surface-variant text-[10px]">No data</span>;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min;
  
  const width = 60;
  const height = 20;
  
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / (range || 1)) * height;
    return `${x},${y}`;
  }).join(' ');

  const lastVal = data[data.length - 1];
  const firstVal = data[0];
  const isUp = lastVal >= firstVal;
  const color = isUp ? '#10B981' : '#F43F5E';

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

export default function EndpointAnalysisPage() {
  const selectedWindowType = useAppSelector(s => s.system.selectedWindowType);
  const batchRows = useAppSelector(s => s.batch.rows);
  const historicalFreq = useAppSelector(s => s.batch.historicalFreq);

  const filtered = useMemo(() => batchRows.filter(r => r.window_type === selectedWindowType), [batchRows, selectedWindowType]);
  const latestRow = filtered.length > 0 ? filtered[filtered.length - 1] : null;

  // ── Top 10 Endpoints Data ──────────────────────────────────────────────────
  const top10Data = useMemo(() => {
    if (!latestRow) return [];
    const data = [];
    // The keys are top_endpoint_1, ... top_endpoint_10
    for (let i = 1; i <= 10; i++) {
      const nameKey = `top_endpoint_${i}` as keyof typeof latestRow;
      const countKey = `top_endpoint_${i}_count` as keyof typeof latestRow;
      const freqKey = `top_endpoint_${i}_freq` as keyof typeof latestRow;
      
      const name = latestRow[nameKey] as string;
      if (name) {
        data.push({
          name,
          shortName: truncate(name, 30),
          count: latestRow[countKey] as number,
          freq: latestRow[freqKey] as number,
        });
      }
    }
    return data;
  }, [latestRow]);

  // ── Endpoint Frequency Shift Data ──────────────────────────────────────────
  const shiftData = useMemo(() => {
    if (!latestRow) return { data: [], keys: [] };
    const top3 = [latestRow.top_endpoint_1, latestRow.top_endpoint_2, latestRow.top_endpoint_3].filter(Boolean);
    
    // Get last 24 hourly windows
    const hourlyHist = historicalFreq.filter(h => h.window_type === 'hourly');
    // Group by window_start
    const windows = Array.from(new Set(hourlyHist.map(h => h.window_start))).sort().slice(-24);
    
    const data = windows.map(ws => {
      const entry: any = { window_start: ws };
      top3.forEach(ep => {
        const h = hourlyHist.find(x => x.window_start === ws && x.endpoint === ep);
        entry[ep] = h ? h.avg_request_count : 0;
      });
      return entry;
    });

    return { data, keys: top3 };
  }, [latestRow, historicalFreq]);

  // ── Unique Endpoints Trend ─────────────────────────────────────────────────
  const uniqueEndpointData = useMemo(() => filtered.slice(-48), [filtered]);

  // ── Historical API Frequency Table ─────────────────────────────────────────
  const [tableFilter, setTableFilter] = useState<'all' | '5min' | 'hourly' | 'daily'>('all');
  const [search, setSearch] = useState('');

  const tableData = useMemo(() => {
    let raw = historicalFreq;
    if (tableFilter !== 'all') raw = raw.filter(r => r.window_type === tableFilter);
    if (search) {
      const s = search.toLowerCase();
      raw = raw.filter(r => r.endpoint.toLowerCase().includes(s));
    }

    // Group by endpoint and window_type to get latest + history for sparkline
    const grouped = new Map<string, { latest: number, history: number[] }>();
    
    // Sort chronological first so we can build history array
    const sorted = [...raw].sort((a, b) => new Date(a.window_start).getTime() - new Date(b.window_start).getTime());
    
    sorted.forEach(r => {
      const key = `${r.endpoint}|${r.window_type}`;
      if (!grouped.has(key)) grouped.set(key, { latest: r.avg_request_count, history: [] });
      const g = grouped.get(key)!;
      g.latest = r.avg_request_count;
      g.history.push(r.avg_request_count);
      // Keep only last 6 for sparkline
      if (g.history.length > 6) g.history.shift();
    });

    // Convert map to array for table
    return Array.from(grouped.entries()).map(([key, val]) => {
      const [endpoint, type] = key.split('|');
      return { endpoint, window_type: type, avg_request_count: val.latest, history: val.history };
    }).slice(0, 50); // Cap at 50

  }, [historicalFreq, tableFilter, search]);

  const columnHelper = createColumnHelper<typeof tableData[0]>();
  const columns = useMemo(() => [
    columnHelper.accessor('endpoint', {
      header: 'Endpoint Path',
      cell: info => <span className="font-mono text-[11px]">{info.getValue()}</span>,
    }),
    columnHelper.accessor('window_type', {
      header: 'Window Type',
      cell: info => <span className="uppercase">{info.getValue()}</span>,
    }),
    columnHelper.accessor('avg_request_count', {
      header: 'Avg Requests',
      cell: info => <span className="font-mono text-[11px]">{formatNumber(info.getValue())}</span>,
    }),
    columnHelper.accessor('history', {
      header: 'Trend (Last 6)',
      cell: info => <Sparkline data={info.getValue()} />,
      enableSorting: false,
    }),
  ], [columnHelper]);

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    initialState: {
      sorting: [{ id: 'avg_request_count', desc: true }],
    },
  });

  if (!latestRow) return null;

  return (
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-lg font-semibold text-on-surface">Endpoint Analysis</h1>
      </div>

      {/* SECTION 1 — KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Dominant Endpoint" value={truncate(latestRow.dominant_endpoint, 25)} title={latestRow.dominant_endpoint} />
        <KpiCard label="Dominant Endpoint Share" value={formatPercent(latestRow.dominant_endpoint_freq)} />
        <KpiCard label="Unique Endpoints" value={formatNumber(latestRow.unique_endpoint_count)} />
        <KpiCard label="Historical Avg Requests" value={formatNumber(latestRow.historical_total_avg_requests)} />
      </div>

      {/* SECTION 2 — Top 10 Endpoints Chart */}
      <div className="bg-bg-surface border border-border-grid rounded-lg h-[400px] flex flex-col">
        <div className="p-4 border-b border-border-grid">
          <h2 className="text-sm font-semibold text-on-surface">Top 10 Endpoints</h2>
        </div>
        <div className="p-4 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={top10Data} margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
              <CartesianGrid stroke="rgb(var(--border-grid))" strokeDasharray="3 3" horizontal={true} vertical={true} />
              <XAxis type="number" stroke="rgb(var(--on-surface-variant))" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(1)}k` : v} />
              <YAxis dataKey="shortName" type="category" width={180} stroke="rgb(var(--on-surface-variant))" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(var(--border-grid), 0.2)' }}
                contentStyle={{ backgroundColor: 'rgb(var(--bg-surface))', borderColor: 'rgb(var(--border-grid))', borderRadius: '0.5rem', fontSize: '11px', fontFamily: 'monospace' }}
                labelFormatter={(label, entries) => entries.length ? entries[0].payload.name : label}
                formatter={(val: number, name: string, props: any) => {
                  if (name === 'count') return [formatNumber(val), 'Requests'];
                  return [val, name];
                }}
              />
              <Bar dataKey="count" name="count" radius={[0, 4, 4, 0]}>
                {top10Data.map((entry, index) => {
                  // Gradient from indigo-500 (#6366f1) to slate-500 (#64748b)
                  const r = Math.round(99 + (100 - 99) * (index / 9));
                  const g = Math.round(102 + (116 - 102) * (index / 9));
                  const b = Math.round(241 + (139 - 241) * (index / 9));
                  return <Cell key={`cell-${index}`} fill={`rgb(${r}, ${g}, ${b})`} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SECTION 3 — Two Charts */}
      <div className="grid grid-cols-12 gap-4">
        
        {/* Endpoint Frequency Shift */}
        <div className="col-span-12 lg:col-span-6 bg-bg-surface border border-border-grid rounded-lg h-[350px] flex flex-col">
          <div className="p-4 border-b border-border-grid">
            <h2 className="text-sm font-semibold text-on-surface">Endpoint Frequency Shift (Top 3)</h2>
          </div>
          <div className="p-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={shiftData.data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgb(var(--border-grid))" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="window_start" stroke="rgb(var(--on-surface-variant))" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(val) => formatChartTime(val, 'hourly')} />
                <YAxis stroke="rgb(var(--on-surface-variant))" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} />
                <Tooltip 
                  labelFormatter={(label) => formatWindowTime(label as string)}
                  contentStyle={{ backgroundColor: 'rgb(var(--bg-surface))', borderColor: 'rgb(var(--border-grid))', borderRadius: '0.5rem', fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                {shiftData.keys.map((key, i) => (
                  <Line key={key} type="monotone" dataKey={key} name={truncate(key, 20)} stroke={['#10b981', '#3b82f6', '#6b7280'][i]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Unique Endpoint Count Trend */}
        <div className="col-span-12 lg:col-span-6 bg-bg-surface border border-border-grid rounded-lg h-[350px] flex flex-col">
          <div className="p-4 border-b border-border-grid">
            <h2 className="text-sm font-semibold text-on-surface">Unique Endpoint Count Trend</h2>
          </div>
          <div className="p-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={uniqueEndpointData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgb(var(--border-grid))" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="window_start" stroke="rgb(var(--on-surface-variant))" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} tickFormatter={(val) => formatChartTime(val, selectedWindowType)} />
                <YAxis stroke="rgb(var(--on-surface-variant))" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip 
                  labelFormatter={(label) => formatWindowTime(label as string)}
                  contentStyle={{ backgroundColor: 'rgb(var(--bg-surface))', borderColor: 'rgb(var(--border-grid))', borderRadius: '0.5rem', fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Line type="stepAfter" dataKey="unique_endpoint_count" name="Unique Endpoints" stroke="#6366f1" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* SECTION 4 — Historical API Frequency Table */}
      <div className="bg-bg-surface border border-border-grid rounded-lg">
        <div className="p-4 border-b border-border-grid flex flex-wrap justify-between items-center gap-4">
          <h2 className="text-sm font-semibold text-on-surface">Historical API Frequency</h2>
          
          <div className="flex gap-4">
            <input 
              type="text"
              placeholder="Search endpoints..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="px-3 py-1.5 bg-surface-container border border-border-grid rounded-md text-xs text-on-surface focus:border-primary focus:outline-none"
            />
            <div className="flex gap-1 bg-surface-container p-1 rounded-lg">
              {(['all', '5min', 'hourly', 'daily'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setTableFilter(type)}
                  className={`px-3 py-1 text-[11px] font-medium rounded transition-colors ${tableFilter === type ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  {type === 'all' ? 'All' : type}
                </button>
              ))}
            </div>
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
                    No matching historical data found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        <div className="p-3 border-t border-border-grid">
          <p className="text-[10px] text-on-surface-variant text-center">
            {tableData.length >= 50 ? 'Showing top 50 endpoints. Use search to find specific paths.' : `Showing ${tableData.length} endpoints.`}
          </p>
        </div>
      </div>

    </div>
  );
}

function KpiCard({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="bg-bg-surface border border-border-grid rounded-lg p-4 hover:border-on-surface-variant/30 transition-colors cursor-default" title={title}>
      <span className="text-xs uppercase tracking-wider font-medium text-on-surface-variant">{label}</span>
      <div className="mt-3">
        <span className="font-mono text-2xl font-semibold text-on-surface">{value}</span>
      </div>
      <div className="w-full h-px bg-border-grid mt-3" />
    </div>
  );
}
