
export interface DnaResult {
  sequence: string;
  hash: string;
  utility_score: number;
  analysis: {
    gc_content: number;
    crispr_potential: string;
    promoter_strength: string;
    description: string;
  };
  model: string;
}

export interface LogEntry {
  type: 'info' | 'success' | 'warning' | 'error' | 'dna';
  message: string;
  timestamp: string;
}

export enum NetworkStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  SCORING = 'SCORING',
  BLOCKCHAIN_SYNC = 'BLOCKCHAIN_SYNC',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}
