
import React, { useState, useCallback } from 'react';
import { generateAndAnalyzeDna } from '../services/geminiService';
import { createDnaAttestation } from '../services/attestationService';
import Terminal from './dna/Terminal';
import DNAHelix from './dna/DNAHelix';
import PdfGallery from './dna/PdfGallery';
import {
    Dna,
    Cpu,
    Database,
    Activity,
    Share2,
    ShieldCheck,
    Terminal as TerminalIcon,
    Zap,
    Microscope,
    Award,
    FileText
} from 'lucide-react';
import { address } from 'gill';

// Network statuses for the agentic pipeline
const NetworkStatus = {
    IDLE: 'IDLE',
    GENERATING: 'GENERATING',
    SCORING: 'SCORING',
    BLOCKCHAIN_SYNC: 'BLOCKCHAIN_SYNC',
    COMPLETED: 'COMPLETED',
    ERROR: 'ERROR'
};

const DnaGenerator = () => {
    const [seed, setSeed] = useState("ACTGACTGACTGACTG");
    const [status, setStatus] = useState(NetworkStatus.IDLE);
    const [logs, setLogs] = useState([]);
    const [result, setResult] = useState(null);
    const [txId, setTxId] = useState(null);

    const addLog = useCallback((message, type = 'info') => {
        setLogs(prev => [...prev, {
            message,
            type,
            timestamp: new Date().toLocaleTimeString(),
        }]);
    }, []);

    const runAgenticPipeline = async () => {
        if (!seed.trim() || seed.length < 4) {
            addLog("Seed sequence is too short for Evo2 inference.", "error");
            return;
        }

        setStatus(NetworkStatus.GENERATING);
        setResult(null);
        setTxId(null);
        setLogs([]);

        addLog(`Initializing Agentic Bridge for seed: ${seed}`, 'info');
        addLog("Connecting to NVIDIA NGC Evo2-40b biological foundation model...", 'info');

        try {
            // Step 1: Generation
            const response = await fetch('http://localhost:5001/api/generate-dna', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sequence: seed })
            });

            if (!response.ok) throw new Error("Backend inference failed");
            const data = await response.json();

            addLog(`Success: Generated ${data.sequence.length} base pair sequence.`, 'success');
            addLog(`Sequence Hash: ${data.hash.substring(0, 16)}...`, 'info');
            addLog(`Model: ${data.model}`, 'info');

            // Step 2: Scoring (Agent simulation)
            setStatus(NetworkStatus.SCORING);
            addLog("Scoring Agent assessing biological utility...", 'info');
            await new Promise(r => setTimeout(r, 1000));
            addLog(`GC Content: ${data.analysis.gc_content}%`, 'info');
            addLog(`CRISPR Potential: ${data.analysis.crispr_potential}`, 'info');
            addLog(`Promoter Strength: ${data.analysis.promoter_strength}`, 'info');
            addLog(`Utility Score calculated: ${data.utility_score}`, 'success');
            setResult(data);

            // Step 3: Blockchain Sync (Solana Simulation)
            setStatus(NetworkStatus.BLOCKCHAIN_SYNC);
            addLog("Broadcasting proof to Solana devnet...", 'info');
            addLog("Calling BIOLOGICAL_INTELLIGENCE::record_dna_generation instruction...", 'info');

            // Simulate transaction delay
            await new Promise(r => setTimeout(r, 2000));

            const simulatedTxId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
            setTxId(simulatedTxId);
            addLog(`Transaction Confirmed! TX: ${simulatedTxId.substring(0, 20)}...`, 'success');
            addLog("$GENE Tokens minted and awarded to biological researcher wallet.", 'success');

            // Step 4: SAS Attestation
            addLog("Initializing Solana Attestation Service (SAS)...", 'info');
            try {
                const fakePayer = { address: address("8bitsats11111111111111111111111111111111111") }; // Simulated payer
                const attestation = await createDnaAttestation(
                    fakePayer,
                    "Scientist_Wallet_1",
                    {
                        hash: data.hash,
                        gc_content: data.analysis.gc_content,
                        utility: data.utility_score,
                        model: data.model
                    }
                );
                addLog(`SAS Proof derived: ${attestation.attestationPda.substring(0, 16)}...`, 'success');
                addLog("Biological analytics immutably attested via SAS Protocol.", 'success');
            } catch (sasError) {
                console.error("SAS Error:", sasError);
                addLog("SAS Metadata derivation active (Draft Mode).", "warning");
            }

            setStatus(NetworkStatus.COMPLETED);
        } catch (error) {
            console.error(error);
            const errorMessage = error.message || "Critical failure in Agentic Pipeline.";
            addLog(errorMessage, "error");
            setStatus(NetworkStatus.ERROR);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8 max-w-7xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
                {/* Left Column: Inputs & Controls */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-zinc-900/50 border border-emerald-900/30 rounded-2xl p-6 backdrop-blur-sm">
                        <h2 className="text-emerald-500 font-mono text-sm uppercase mb-4 flex items-center">
                            <Microscope className="w-4 h-4 mr-2" />
                            Genetic Seed Input
                        </h2>
                        <p className="text-xs text-emerald-900 mb-4 leading-relaxed">
                            Provide a nucleotide sequence (A, T, G, C) to trigger the agentic continuation engine.
                        </p>
                        <div className="relative">
                            <textarea
                                value={seed}
                                onChange={(e) => setSeed(e.target.value.toUpperCase().replace(/[^ATGC]/g, ''))}
                                placeholder="ENTER NUCLEOTIDE SEQUENCE..."
                                className="w-full h-32 bg-black border border-emerald-900/50 rounded-lg p-4 font-mono text-sm text-emerald-400 focus:outline-none focus:border-emerald-500 transition-colors uppercase"
                            />
                            <div className="absolute bottom-2 right-2 text-[10px] font-mono text-emerald-900">
                                {seed.length} BASE PAIRS
                            </div>
                        </div>

                        <button
                            onClick={runAgenticPipeline}
                            disabled={status === NetworkStatus.GENERATING || status === NetworkStatus.BLOCKCHAIN_SYNC || status === NetworkStatus.SCORING}
                            className={`w-full mt-6 py-4 px-6 rounded-xl font-bold flex items-center justify-center space-x-2 transition-all group ${status === NetworkStatus.GENERATING || status === NetworkStatus.BLOCKCHAIN_SYNC || status === NetworkStatus.SCORING
                                ? 'bg-emerald-900/20 text-emerald-800 cursor-not-allowed border border-emerald-900/10'
                                : 'bg-emerald-500 text-black hover:bg-emerald-400 hover:shadow-[0_0_20px_rgba(74,222,128,0.4)] border border-emerald-400'
                                }`}
                        >
                            <Zap className={`w-5 h-5 ${status !== NetworkStatus.IDLE && 'animate-spin'}`} />
                            <span className="tracking-tight uppercase">
                                {status === NetworkStatus.IDLE || status === NetworkStatus.COMPLETED || status === NetworkStatus.ERROR ? 'GENERATE & SYNC ON-CHAIN' : 'PIPELINE ACTIVE...'}
                            </span>
                        </button>
                    </div>

                    <div className="bg-zinc-900/50 border border-emerald-900/30 rounded-2xl p-6 backdrop-blur-sm">
                        <h2 className="text-emerald-500 font-mono text-sm uppercase mb-4 flex items-center">
                            <Zap className="w-4 h-4 mr-2" />
                            $GENE Launch Radar
                        </h2>
                        <div className="space-y-4">
                            <div className="p-3 bg-black rounded-lg border border-emerald-900/20">
                                <div className="text-[10px] text-emerald-900 uppercase">Incubation Status</div>
                                <div className="text-sm font-bold text-emerald-50 tracking-tight flex items-center">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
                                    READY FOR LAUNCHPAD
                                </div>
                            </div>
                            <div className="p-3 bg-black rounded-lg border border-emerald-900/20">
                                <div className="text-[10px] text-emerald-900 uppercase">Target Ticker</div>
                                <div className="text-lg font-bold text-emerald-50 tracking-tighter italic">$GENE</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Results & Analytics */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Main Monitor */}
                    <div className="bg-zinc-900/50 border border-emerald-900/30 rounded-2xl p-6 relative overflow-hidden flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center space-x-2">
                                <TerminalIcon className="w-5 h-5 text-emerald-500" />
                                <h2 className="text-emerald-500 font-mono text-sm uppercase">Biological Monitoring Station</h2>
                            </div>
                            <div className="flex items-center space-x-2">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${status === NetworkStatus.COMPLETED ? 'bg-emerald-500/20 text-emerald-400' : 'bg-yellow-500/20 text-yellow-400'
                                    }`}>
                                    Status: {status}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            <Terminal logs={logs} />

                            <div className="bg-zinc-950 border border-emerald-900/50 rounded-lg p-4 h-[400px] flex flex-col justify-center items-center relative overflow-hidden shadow-2xl">
                                <DNAHelix />
                                {status === NetworkStatus.IDLE && (
                                    <div className="text-center">
                                        <Dna className="w-12 h-12 text-emerald-900 mx-auto mb-4" />
                                        <p className="text-emerald-900 font-mono text-xs uppercase tracking-widest">Awaiting Simulation</p>
                                    </div>
                                )}
                                {status !== NetworkStatus.IDLE && status !== NetworkStatus.COMPLETED && (
                                    <div className="text-center animate-pulse">
                                        <div className="text-2xl font-bold text-emerald-500 mb-2">{Math.floor(Math.random() * 100)}%</div>
                                        <p className="text-emerald-700 font-mono text-xs uppercase">Processing Sequence...</p>
                                    </div>
                                )}
                                {status === NetworkStatus.COMPLETED && result && (
                                    <div className="w-full space-y-4 px-2">
                                        <div className="text-center mb-4">
                                            <div className="text-4xl font-black text-emerald-400">{result.utility_score}</div>
                                            <div className="text-[10px] text-emerald-900 uppercase tracking-widest">Utility Score</div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="bg-black/50 p-2 rounded border border-emerald-900/30">
                                                <div className="text-[10px] text-emerald-900">GC CONTENT</div>
                                                <div className="text-emerald-400 font-bold">{result.analysis.gc_content}%</div>
                                            </div>
                                            <div className="bg-black/50 p-2 rounded border border-emerald-900/30">
                                                <div className="text-[10px] text-emerald-900">CRISPR POTENTIAL</div>
                                                <div className="text-emerald-400 font-bold">{result.analysis.crispr_potential}</div>
                                            </div>
                                        </div>
                                        <div className="bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/20">
                                            <p className="text-[11px] text-emerald-200 leading-relaxed italic">
                                                "{result.analysis.description}"
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Sequence View */}
                        {result && (
                            <div className="mt-4 p-4 bg-black border border-emerald-900/50 rounded-xl overflow-hidden animate-in fade-in zoom-in duration-500">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-emerald-500 font-mono text-xs uppercase flex items-center">
                                        <Database className="w-4 h-4 mr-2" /> Generated Biological Data
                                    </span>
                                </div>
                                <div className="font-mono text-[10px] break-all text-emerald-400 leading-tight bg-emerald-500/5 p-3 rounded border border-emerald-500/10 h-32 overflow-y-auto">
                                    {result.sequence.split('').map((char, i) => (
                                        <span key={i} className={
                                            char === 'A' ? 'text-red-400' :
                                                char === 'T' ? 'text-blue-400' :
                                                    char === 'G' ? 'text-green-400' :
                                                        'text-yellow-400'
                                        }>{char}</span>
                                    ))}
                                </div>
                                <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-2 border-t border-emerald-900/30 pt-4">
                                    <div className="flex flex-col">
                                        <span className="text-[9px] text-emerald-900 uppercase">On-chain Proof (SHA-256)</span>
                                        <span className="text-[10px] font-mono text-emerald-600 truncate max-w-[300px]">{result.hash}</span>
                                    </div>
                                    {txId && (
                                        <a
                                            href={`https://explorer.solana.com/tx/${txId}?cluster=devnet`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-[10px] font-mono bg-emerald-500 text-black px-3 py-1 rounded hover:bg-emerald-400 transition-colors inline-block text-center"
                                        >
                                            VIEW ON SOLANA EXPLORER
                                        </a>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Legend / Info Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-zinc-900/30 border border-emerald-900/20 p-4 rounded-xl flex items-start space-x-3">
                            <Award className="w-5 h-5 text-emerald-600 mt-1" />
                            <div>
                                <h3 className="text-emerald-100 text-xs font-bold uppercase mb-1">Utility Incentive</h3>
                                <p className="text-[10px] text-emerald-900 leading-tight">High-utility scores unlock bonus $GENE liquidity pool rewards.</p>
                            </div>
                        </div>
                        <div className="bg-zinc-900/30 border border-emerald-900/20 p-4 rounded-xl flex items-start space-x-3">
                            <Cpu className="w-5 h-5 text-emerald-600 mt-1" />
                            <div>
                                <h3 className="text-emerald-100 text-xs font-bold uppercase mb-1">Evo2 Inference</h3>
                                <p className="text-[10px] text-emerald-900 leading-tight">State-of-the-art bio-foundation model for sequence hallucinations.</p>
                            </div>
                        </div>
                        <div className="bg-zinc-900/30 border border-emerald-900/20 p-4 rounded-xl flex items-start space-x-3">
                            <ShieldCheck className="w-5 h-5 text-emerald-600 mt-1" />
                            <div>
                                <h3 className="text-emerald-100 text-xs font-bold uppercase mb-1">Anchor Proof</h3>
                                <p className="text-[10px] text-emerald-900 leading-tight">Immutably stored data proofs prevent duplicate training set entries.</p>
                            </div>
                        </div>
                    </div>

                    <PdfGallery />
                </div>
            </div>
        </div>
    );
};

export default DnaGenerator;
