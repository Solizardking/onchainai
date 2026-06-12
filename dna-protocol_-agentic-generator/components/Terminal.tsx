
import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface TerminalProps {
  logs: LogEntry[];
}

const Terminal: React.FC<TerminalProps> = ({ logs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getTypeStyles = (type: LogEntry['type']) => {
    switch (type) {
      case 'info': return 'text-blue-400';
      case 'success': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'error': return 'text-red-400';
      case 'dna': return 'text-purple-400 font-bold';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="bg-zinc-950 border border-emerald-900/50 rounded-lg p-4 h-[400px] flex flex-col font-mono text-sm shadow-2xl overflow-hidden relative">
      <div className="flex items-center justify-between mb-4 border-b border-emerald-900/30 pb-2">
        <div className="flex space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-900/50"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-900/50"></div>
          <div className="w-3 h-3 rounded-full bg-green-900/50"></div>
        </div>
        <span className="text-emerald-700 text-xs tracking-widest uppercase">Agent Output Log</span>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar scroll-smooth"
      >
        {logs.map((log, idx) => (
          <div key={idx} className="flex flex-col animate-in fade-in slide-in-from-left-2 duration-300">
            <div className="flex items-baseline space-x-2">
              <span className="text-emerald-900 text-[10px] whitespace-nowrap">[{log.timestamp}]</span>
              <span className={`${getTypeStyles(log.type)} uppercase text-[10px] font-bold min-w-[60px]`}>
                {log.type}
              </span>
              <span className="text-emerald-100 flex-1">{log.message}</span>
            </div>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-emerald-900 italic text-center mt-20">Awaiting input signal...</div>
        )}
      </div>
      
      <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-zinc-950 to-transparent pointer-events-none"></div>
    </div>
  );
};

export default Terminal;
