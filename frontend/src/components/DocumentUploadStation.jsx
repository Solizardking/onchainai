import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import {
    Cloud,
    FileText,
    CheckCircle,
    AlertCircle,
    Loader2,
    Cpu,
    Zap,
    Shield,
    Upload
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';

const GlassCard = ({ children, className }) => (
    <div className={cn(
        "backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl shadow-[0_8px_32px_0_rgba(31,38,135,0.37)] hover:border-white/20 transition-all duration-300",
        className
    )}>
        {children}
    </div>
);

const AnalysisResult = ({ result }) => {
    if (!result) return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full space-y-6"
        >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <GlassCard className="p-4 flex flex-col items-center justify-center text-center space-y-2">
                    <div className="p-3 rounded-full bg-blue-500/20 text-blue-400">
                        <Cpu size={24} />
                    </div>
                    <p className="text-sm text-gray-400">Utility Score</p>
                    <p className="text-2xl font-bold text-white">{result.value_assessment?.utility_score || 0}/100</p>
                </GlassCard>

                <GlassCard className="p-4 flex flex-col items-center justify-center text-center space-y-2">
                    <div className="p-3 rounded-full bg-purple-500/20 text-purple-400">
                        <Zap size={24} />
                    </div>
                    <p className="text-sm text-gray-400">Solana Relevance</p>
                    <p className="text-2xl font-bold text-white">{result.ai_analysis?.solana_relevance || 0}%</p>
                </GlassCard>

                <GlassCard className="p-4 flex flex-col items-center justify-center text-center space-y-2">
                    <div className="p-3 rounded-full bg-amber-500/20 text-amber-400">
                        <Shield size={24} />
                    </div>
                    <p className="text-sm text-gray-400">Quality Score</p>
                    <p className="text-2xl font-bold text-white">
                        {result.quality_metrics?.overall_score?.toFixed(1) || 0}
                    </p>
                </GlassCard>

                <GlassCard className="p-4 flex flex-col items-center justify-center text-center space-y-2">
                    <div className="p-3 rounded-full bg-emerald-500/20 text-emerald-400">
                        <CheckCircle size={24} />
                    </div>
                    <p className="text-sm text-gray-400">Confidence</p>
                    <p className="text-2xl font-bold text-white">
                        {result.ai_analysis?.confidence_score?.toFixed(1) || 0}%
                    </p>
                </GlassCard>
            </div>

            <GlassCard className="p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Analysis Insights</h3>
                <div className="space-y-4">
                    <div>
                        <h4 className="text-sm font-medium text-gray-400 mb-2">Key Topics</h4>
                        <div className="flex flex-wrap gap-2">
                            {result.ai_analysis?.topics?.map((topic, i) => (
                                <span key={i} className="px-3 py-1 text-xs rounded-full bg-white/10 text-white border border-white/5">
                                    {topic}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-sm font-medium text-gray-400 mb-2">Recommendation</h4>
                        <ul className="space-y-2">
                            {result.ai_recommendations?.slice(0, 3).map((rec, i) => (
                                <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
                                    {rec}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </GlassCard>
        </motion.div>
    );
};

export const DocumentUploadStation = ({ onUploadSuccess }) => {
    const [isDragActive, setIsDragActive] = useState(false);
    const [files, setFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [error, setError] = useState(null);

    const onDrop = useCallback(acceptedFiles => {
        setFiles(acceptedFiles);
        setAnalysisResult(null);
        setError(null);
    }, []);

    const { getRootProps, getInputProps } = useDropzone({
        onDrop,
        onDragEnter: () => setIsDragActive(true),
        onDragLeave: () => setIsDragActive(false),
        onDropAccepted: () => setIsDragActive(false),
        accept: {
            'application/pdf': ['.pdf'],
            'text/csv': ['.csv'],
            'application/json': ['.json'],
            'text/plain': ['.txt']
        }
    });

    const handleUpload = async () => {
        if (files.length === 0) return;

        setUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append('file', files[0]);

        try {
            const response = await fetch('http://localhost:5001/api/data/submit', {
                method: 'POST',
                headers: {
                    // No content-type for FormData, browser sets it with boundary
                },
                body: formData
            });

            if (!response.ok) throw new Error('Upload failed');

            const data = await response.json();
            setAnalysisResult(data.data); // Assuming response structure
            if (onUploadSuccess) onUploadSuccess(data);

        } catch (err) {
            setError(err.message);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto p-6 space-y-8">
            <div className="text-center space-y-2 mb-8">
                <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
                    Enterprise Data Engine
                </h2>
                <p className="text-gray-400">
                    Advanced document analysis powered by Gemini Vision & Solana AI
                </p>
            </div>

            <div className="relative group">
                <div className={cn(
                    "absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200",
                    isDragActive && "opacity-75"
                )} />

                <GlassCard className="relative p-1">
                    <div
                        {...getRootProps()}
                        className={cn(
                            "border-2 border-dashed border-white/10 rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 bg-black/20",
                            isDragActive && "border-blue-500/50 bg-blue-500/5",
                            "flex flex-col items-center justify-center min-h-[300px]"
                        )}
                    >
                        <input {...getInputProps()} />

                        <AnimatePresence mode="wait">
                            {files.length > 0 ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    className="space-y-4"
                                >
                                    <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center border border-white/10">
                                        <FileText className="w-10 h-10 text-blue-400" />
                                    </div>
                                    <div>
                                        <p className="text-lg font-medium text-white">{files[0].name}</p>
                                        <p className="text-sm text-gray-400">{(files[0].size / 1024 / 1024).toFixed(2)} MB</p>
                                    </div>
                                    {uploading ? (
                                        <div className="flex items-center justify-center gap-2 text-blue-400">
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            <span>Processing Intelligence...</span>
                                        </div>
                                    ) : !analysisResult && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleUpload(); }}
                                            className="px-6 py-2 rounded-full bg-white text-black font-medium hover:bg-gray-200 transition-colors flex items-center gap-2 mx-auto"
                                        >
                                            <Upload size={18} />
                                            Analyze Document
                                        </button>
                                    )}
                                </motion.div>
                            ) : (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="space-y-6"
                                >
                                    <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-tr from-blue-500/10 to-purple-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500">
                                        <Cloud className="w-12 h-12 text-gray-400 group-hover:text-blue-400 transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-xl font-medium text-white">
                                            Drop enterprise documents here
                                        </p>
                                        <p className="text-sm text-gray-400 max-w-sm mx-auto">
                                            Support for PDF, CSV (Trading Data), JSON, and Text.
                                            <span className="block mt-1 text-xs text-blue-400/80">
                                                Powered by Google Gemini 2.0 Flash
                                            </span>
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </GlassCard>
            </div>

            <AnimatePresence>
                {analysisResult && <AnalysisResult result={analysisResult} />}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 flex items-center gap-3"
                    >
                        <AlertCircle size={20} />
                        <p>{error}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default DocumentUploadStation;
