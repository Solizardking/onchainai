
import React from 'react';
import { FileText, ExternalLink, Download, Eye, ShieldCheck, Database } from 'lucide-react';

interface PdfDocument {
    title: string;
    url: string;
    description: string;
    date: string;
    category: string;
}

const docs: PdfDocument[] = [
    {
        title: "Agentic DNA Protocol Whitepaper",
        url: "https://pub-b283e3073dcf44a68b153d97c0281456.r2.dev/pdfs/Agentic_DNA_Protocol_for_Autonomous_Life%20(1).pdf",
        description: "Foundational architecture for the Agentic DNA Protocol and autonomous life simulation on Solana.",
        date: "2024-02-05",
        category: "Architecture"
    },
    {
        title: "Evo2 Model Research",
        url: "#",
        description: "Technical deep-dive into the biological foundation model used for sequence generation.",
        date: "2024-01-15",
        category: "Inference"
    }
];

const PdfGallery: React.FC = () => {
    return (
        <div className="w-full bg-zinc-900/30 border border-emerald-900/20 rounded-2xl p-6 backdrop-blur-sm mt-8 relative overflow-hidden">
            {/* Decorative Background Elements */}
            <div className="absolute top-0 right-0 p-8 opacity-5">
                <Database className="w-32 h-32 text-emerald-500" />
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <h2 className="text-emerald-500 font-mono text-sm uppercase flex items-center tracking-widest">
                        <FileText className="w-5 h-5 mr-3" />
                        Distributed Storage Gallery
                    </h2>
                    <p className="text-[10px] text-emerald-900 font-mono mt-1 uppercase tracking-tighter">Verified Protocol Documentation Assets</p>
                </div>
                <div className="flex items-center space-x-3">
                    <span className="text-[9px] font-mono text-emerald-900 bg-emerald-500/5 px-2 py-1 rounded border border-emerald-500/10 flex items-center">
                        <ShieldCheck className="w-3 h-3 mr-1 text-emerald-500" />
                        STORAGE: CLOUDFLARE R2
                    </span>
                    <span className="text-[9px] font-mono text-emerald-900 bg-emerald-500/5 px-2 py-1 rounded border border-emerald-500/10">
                        CID: b283e30...
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {docs.map((doc, idx) => (
                    <div key={idx} className="group relative bg-black/40 border border-emerald-900/30 rounded-xl p-5 hover:border-emerald-500/50 transition-all duration-300 hover:shadow-[0_0_20px_rgba(16,185,129,0.05)] overflow-hidden">
                        <div className="absolute top-0 right-0 bg-emerald-500/10 text-emerald-500 text-[8px] font-mono px-2 py-1 rounded-bl-lg uppercase tracking-widest">
                            {doc.category}
                        </div>

                        <div className="flex items-start justify-between mb-4">
                            <div className="p-2 bg-emerald-500/5 rounded-lg border border-emerald-500/10 group-hover:bg-emerald-500/10 transition-colors">
                                <FileText className="w-6 h-6 text-emerald-500" />
                            </div>
                        </div>

                        <h3 className="text-emerald-50 font-bold text-sm mb-2 group-hover:text-emerald-400 transition-colors">
                            {doc.title}
                        </h3>
                        <p className="text-[11px] text-emerald-900 leading-relaxed mb-4 h-12 overflow-hidden italic">
                            {doc.description}
                        </p>

                        <div className="flex items-center justify-between pt-4 border-t border-emerald-900/10">
                            <div className="flex flex-col">
                                <span className="text-[8px] font-mono text-emerald-900 uppercase">Released</span>
                                <span className="text-[10px] font-mono text-emerald-700">{doc.date}</span>
                            </div>
                            <a
                                href={doc.url === "#" ? undefined : doc.url}
                                className={`text-[9px] font-mono font-bold px-3 py-1 rounded border transition-all flex items-center space-x-2 ${doc.url === "#"
                                        ? 'text-emerald-900 bg-transparent border-emerald-900/20 cursor-not-allowed'
                                        : 'text-black bg-emerald-500 border-emerald-400 hover:bg-emerald-400 hover:shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                                    }`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <span>{doc.url === "#" ? 'ENCRYPTED' : 'OPEN DOC'}</span>
                                {doc.url !== "#" && <ExternalLink className="w-3 h-3" />}
                            </a>
                        </div>
                    </div>
                ))}

                {/* Sync Card */}
                <div className="border border-emerald-900/5 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-emerald-900/20 min-h-[180px] group transition-all">
                    <Download className="w-8 h-8 mb-2 opacity-20 group-hover:animate-bounce" />
                    <span className="text-[9px] font-mono uppercase tracking-[0.2em]">Synchronizing Objects...</span>
                </div>
            </div>
        </div>
    );
};

export default PdfGallery;
