
import React from 'react';

const DNAHelix: React.FC = () => {
  return (
    <div className="w-full flex justify-center py-8">
      <svg width="400" height="100" viewBox="0 0 400 100" className="opacity-40">
        {[...Array(20)].map((_, i) => {
          const delay = i * 0.1;
          const x = i * 20;
          return (
            <g key={i}>
              <circle r="3" fill="#4ade80" cx={x}>
                <animate 
                  attributeName="cy" 
                  values="20;80;20" 
                  dur="2s" 
                  begin={`${delay}s`} 
                  repeatCount="indefinite" 
                />
              </circle>
              <circle r="3" fill="#3b82f6" cx={x}>
                <animate 
                  attributeName="cy" 
                  values="80;20;80" 
                  dur="2s" 
                  begin={`${delay}s`} 
                  repeatCount="indefinite" 
                />
              </circle>
              <line stroke="#10b981" strokeWidth="0.5" x1={x} x2={x}>
                <animate attributeName="y1" values="20;80;20" dur="2s" begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="y2" values="80;20;80" dur="2s" begin={`${delay}s`} repeatCount="indefinite" />
              </line>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default DNAHelix;
