'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useAppSelector, useAppDispatch } from '../../redux/hooks';
import { addForensicPayload } from '../../redux/trapSlice';

const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'python-requests/2.28.0',
  'curl/7.68.0',
  'Nmap Scripting Engine',
  'Go-http-client/1.1'
];

export default function TrapNetPage() {
  const dispatch = useAppDispatch();
  const deployments = useAppSelector(s => s.trap.deployments);
  const bannedIPs = useAppSelector(s => s.trap.bannedIPs);
  const forensicPayloads = useAppSelector(s => s.trap.forensicPayloads);
  
  const [trapnetEnabled, setTrapnetEnabled] = useState(true);
  const [selectedTrap, setSelectedTrap] = useState<string | null>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [forensicPayloads, selectedTrap]);

  // Simulate active stream
  useEffect(() => {
    if (!trapnetEnabled) return;

    const interval = setInterval(() => {
      // 30% chance to generate a log every 2 seconds
      if (Math.random() > 0.3) return;
      dispatch(addForensicPayload({
        id: `FRN-${Date.now()}`,
        created_at: new Date().toISOString(),
        header: `Host: target.local\nUser-Agent: ${userAgents[Math.floor(Math.random()*userAgents.length)]}`,
        payload_data: `{"username":"admin","password":"' OR 1=1--"}`,
        signature: Math.random() > 0.5 ? 'SQLi Attempt' : 'DirBuster Scan',
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, [trapnetEnabled, dispatch]);

  const activeTrap = useMemo(() => deployments.find(d => d.id === selectedTrap), [deployments, selectedTrap]);
  const terminalTitle = activeTrap ? `>_ TrapNet Forensic Stream — ${activeTrap.path}` : `>_ TrapNet Forensic Stream (tty1)`;

  return (
    <div className="p-5 h-[calc(100vh-64px)] flex flex-col space-y-4" style={{ fontFamily: 'Inter, sans-serif' }}>
      
      {/* Header */}
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-[#111827]">TrapNet (Active Deception)</h1>
          <p className="text-[13px] text-[#6b7280]">Independent honeypot and decoy layer</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-medium text-[#111827]">Engine Status:</span>
            {trapnetEnabled ? (
              <span className="flex items-center gap-1.5 px-2 py-1 bg-[#10b981]/10 text-[#10b981] text-[11px] font-bold rounded-md uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" /> Armed
              </span>
            ) : (
              <span className="px-2 py-1 bg-[#f3f4f6] text-[#6b7280] text-[11px] font-bold rounded-md uppercase tracking-wider">
                Disarmed
              </span>
            )}
          </div>
          <button
            onClick={() => setTrapnetEnabled(!trapnetEnabled)}
            className={`px-4 py-2 text-[13px] font-semibold rounded-lg transition-colors border ${
              trapnetEnabled 
                ? 'bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/20 hover:bg-[#ef4444]/20' 
                : 'bg-[#10b981]/10 text-[#10b981] border-[#10b981]/20 hover:bg-[#10b981]/20'
            }`}
          >
            {trapnetEnabled ? 'Kill Engine' : 'Arm Engine'}
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
        
        {/* Left Column (Stack of Active Deployments & Banned IPs) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-6 min-h-0">
          
          {/* Active Deployments */}
          <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg flex flex-col" style={{ flex: '3 1 0%' }}>
            <div className="p-4 border-b border-[#e5e7eb] flex justify-between items-center shrink-0">
              <h2 className="text-sm font-semibold text-[#111827]">Active Deployments</h2>
              <span className="text-[11px] text-[#6b7280] font-medium bg-[#f3f4f6] px-2 py-0.5 rounded-full">{deployments.length}</span>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {deployments.map(d => {
                const isSelected = selectedTrap === d.id;
                const statusColor = d.status === 'ACTIVE' ? '#10b981' : '#ef4444';
                
                return (
                  <div 
                    key={d.id} 
                    onClick={() => setSelectedTrap(isSelected ? null : d.id)}
                    className={`bg-[#f9fafb] border border-[#e5e7eb] rounded-md p-3 flex justify-between items-center cursor-pointer transition-all ${
                      isSelected ? 'shadow-sm' : 'hover:border-[#d1d5db]'
                    }`}
                    style={{ borderLeft: `3px solid ${isSelected ? statusColor : 'transparent'}` }}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[10px] text-[#6b7280]">{d.id}</span>
                        {d.status === 'ACTIVE' ? (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-[#10b981]/10 text-[#10b981] px-1.5 py-0.5 rounded">Active</span>
                        ) : (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-[#ef4444]/10 text-[#ef4444] px-1.5 py-0.5 rounded">Trapped</span>
                        )}
                      </div>
                      <span className="font-mono text-[13px] text-[#111827]">{d.path}</span>
                      <p className="text-[10px] text-[#6b7280] mt-1">Deployed: {new Date(d.deployed_at || d.deployedAt || '').toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#6b7280] uppercase tracking-wider block mb-1">Type</span>
                      <span className="text-[11px] font-medium text-[#374151] bg-[#e5e7eb] px-2 py-0.5 rounded">{d.type}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="h-px bg-[#e5e7eb] flex-1"></div>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#6b7280]">Threat Actors</span>
            <div className="h-px bg-[#e5e7eb] flex-1"></div>
          </div>

          {/* Banned Threat Actors */}
          <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-lg flex flex-col" style={{ flex: '2 1 0%' }}>
            <div className="p-4 border-b border-[#e5e7eb] shrink-0 flex justify-between items-center">
              <h2 className="text-sm font-semibold text-[#111827]">Banned Threat Actors</h2>
              <span className="text-[11px] text-[#ef4444] font-medium bg-[#ef4444]/10 px-2 py-0.5 rounded-full">{bannedIPs.length} Blocked</span>
            </div>
            <div className="overflow-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th className="bg-[#f9fafb] px-4 py-2 text-[10px] font-semibold text-[#6b7280] uppercase tracking-wider">IP Address</th>
                    <th className="bg-[#f9fafb] px-4 py-2 text-[10px] font-semibold text-[#6b7280] uppercase tracking-wider">Trigger Path</th>
                    <th className="bg-[#f9fafb] px-4 py-2 text-[10px] font-semibold text-[#6b7280] uppercase tracking-wider">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {bannedIPs.map((ban, i) => (
                    <tr key={i} className="border-b border-[#e5e7eb] last:border-0 hover:bg-[#f9fafb]">
                      <td className="px-4 py-2 font-mono text-[11px] text-[#ef4444]">{ban.ip}</td>
                      <td className="px-4 py-2 font-mono text-[11px] text-[#6b7280]">{ban.url}</td>
                      <td className="px-4 py-2 text-[11px] text-[#111827]">{ban.reason}</td>
                    </tr>
                  ))}
                  {bannedIPs.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-[12px] text-[#6b7280]">No active bans.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          
        </div>

        {/* Right Column (Terminal) */}
        <div className="col-span-12 lg:col-span-7 bg-[#111827] rounded-lg border border-[#1f2937] flex flex-col min-h-[400px]">
          <div className="bg-[#1f2937] px-4 py-2 flex items-center justify-between shrink-0 rounded-t-lg">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#ef4444]"></div>
                <div className="w-3 h-3 rounded-full bg-[#3b82f6]"></div>
                <div className="w-3 h-3 rounded-full bg-[#10b981]"></div>
              </div>
              <span className="text-[12px] font-mono text-[#9ca3af] ml-2">{terminalTitle}</span>
            </div>
            {trapnetEnabled && (
              <span className="flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-[#10b981] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10b981]"></span>
              </span>
            )}
          </div>
          <div className="p-4 flex-1 overflow-y-auto font-mono text-[12px] leading-relaxed relative">
            {!trapnetEnabled && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#111827]/80 backdrop-blur-sm z-10">
                <span className="text-[#ef4444] font-bold tracking-widest uppercase">Engine Disarmed — No Data Stream</span>
              </div>
            )}
            
            {activeTrap?.status === 'TRAPPED' ? (
              // Show static trapped log
              <div className="mb-4">
                <div className="text-[#ef4444] font-bold mb-2">[TRAP TRIGGERED]</div>
                <div className="text-[#9ca3af] mb-4">
                  <div>Endpoint: <span className="text-white">{activeTrap.path}</span></div>
                  <div>Type: <span className="text-white">{activeTrap.type}</span></div>
                  <div>Deployed: <span className="text-white">{new Date(activeTrap.deployed_at || activeTrap.deployedAt || '').toLocaleString()}</span></div>
                </div>
                <div className="text-[#10b981] mb-1">
                  {'>>'} PAYLOAD CAPTURED AT TRIGGER
                </div>
                <div className="text-[#3b82f6] mb-4">
                  {'>>'} MATCHED SIGNATURE: SQLi Attempt
                </div>
                <div className="pl-4 py-2 border-l-2 border-[#1f2937] bg-[#1f2937]/50 text-[#d1d5db] whitespace-pre-wrap">
                  {`Host: target.local\nUser-Agent: python-requests/2.28.0\n\n' UNION SELECT username, password FROM admin_users WHERE '1'='1`}
                </div>
              </div>
            ) : (
              // Show active forensic stream
              trapnetEnabled && forensicPayloads.map((p, i) => (
                <div key={i} className="mb-4">
                  <div className="flex gap-2 items-center text-[#10b981] mb-1">
                    <span>[{new Date(p.created_at || p.timestamp || '').toLocaleTimeString()}]</span>
                    <span className="text-[#9ca3af]">PAYLOAD CAPTURED</span>
                  </div>
                  <div className="text-[#3b82f6] mb-1">
                    {'>>'} MATCHED SIGNATURE: {p.signature}
                  </div>
                  <div className="pl-4 py-2 border-l-2 border-[#1f2937] bg-[#1f2937]/50 text-[#d1d5db] whitespace-pre-wrap">
                    {p.header}{'\n\n'}{typeof p.payload_data === 'string' ? p.payload_data : JSON.stringify(p.payload_data)}
                  </div>
                </div>
              ))
            )}
            <div ref={terminalEndRef} />
          </div>
        </div>

      </div>
    </div>
  );
}
