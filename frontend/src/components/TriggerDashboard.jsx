import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Server, Database, RefreshCw, Zap, TrendingUp, Clock, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

const TriggerDashboard = () => {
    const [latestReport, setLatestReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState("connecting"); // connecting, connected, error

    const fetchReport = async () => {
        try {
            setLoading(true);
            const response = await fetch('http://localhost:5001/api/data/latest-market-report');
            if (response.ok) {
                const data = await response.json();
                setLatestReport(data);
                setLastUpdated(new Date());
                setConnectionStatus("connected");
            } else {
                setConnectionStatus("error");
            }
        } catch (error) {
            console.error("Failed to fetch report:", error);
            setConnectionStatus("error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReport();
        const interval = setInterval(fetchReport, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    // Format the raw content content to be more readable
    const formatContent = (content) => {
        if (!content) return "Waiting for data...";
        return content.split('\n').map((line, i) => (
            <div key={i} className={`mb-1 ${line.includes("Source:") ? "text-blue-400 font-bold" : ""} ${line.includes("Analysis Request:") ? "text-yellow-400 mt-4 font-bold" : ""}`}>
                {line}
            </div>
        ));
    };

    return (
        <div className="container mx-auto px-4 py-8">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
            >
                <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600 mb-2">
                    Real-Time Trigger Dashboard
                </h1>
                <p className="text-muted-foreground text-lg">
                    Live monitoring of Solana market data via Birdeye WebSockets & Trigger.dev
                </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Status Card */}
                <Card className="bg-card/50 backdrop-blur border-primary/20">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">System Status</CardTitle>
                        <Activity className={`h-4 w-4 ${connectionStatus === 'connected' ? 'text-green-500' : 'text-red-500'}`} />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold flex items-center gap-2">
                            {connectionStatus === 'connected' ? 'Operational' : 'Disconnected'}
                            <span className="relative flex h-3 w-3">
                                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${connectionStatus === 'connected' ? 'bg-green-400' : 'bg-red-400'}`}></span>
                                <span className={`relative inline-flex rounded-full h-3 w-3 ${connectionStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Backend: Port 5001 | Trigger.dev: Active
                        </p>
                    </CardContent>
                </Card>

                {/* Last Update Card */}
                <Card className="bg-card/50 backdrop-blur border-primary/20">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Last Scan</CardTitle>
                        <Clock className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {latestReport?.timestamp ? new Date(latestReport.timestamp).toLocaleTimeString() : "Pending..."}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Frequency: Every 10 mins
                        </p>
                    </CardContent>
                </Card>

                {/* AI Quality Score */}
                <Card className="bg-card/50 backdrop-blur border-primary/20">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Data Quality Score</CardTitle>
                        <Zap className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-yellow-500">
                            {latestReport?.metrics?.overall_score || "N/A"}/100
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Relevance: {latestReport?.metrics?.relevance || 0}%
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Live Data Feed */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <Card className="h-[600px] border-primary/20 flex flex-col">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Server className="h-5 w-5 text-purple-400" />
                                Live Market Feed
                            </CardTitle>
                            <CardDescription>
                                Raw data stream from Birdeye WebSocket (wss://public-api.birdeye.so)
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 overflow-hidden p-0">
                            <ScrollArea className="h-full w-full p-6 bg-black/40 font-mono text-sm text-green-400">
                                {formatContent(latestReport?.content)}
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* AI Analysis & Recommendations */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <Card className="h-[600px] border-primary/20 flex flex-col">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Database className="h-5 w-5 text-pink-400" />
                                AI Analysis Insights
                            </CardTitle>
                            <CardDescription>
                                Real-time processing via Google Gemini
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 p-6 space-y-6">
                            <div>
                                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4" />
                                    Key Insights
                                </h3>
                                <div className="space-y-2">
                                    {latestReport?.recommendations?.length > 0 ? (
                                        latestReport.recommendations.map((rec, i) => (
                                            <div key={i} className="flex items-start gap-2 bg-secondary/20 p-3 rounded-lg">
                                                <Badge variant="outline" className="mt-1">{i + 1}</Badge>
                                                <p className="text-sm">{rec}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-muted-foreground italic flex items-center gap-2">
                                            <AlertCircle className="h-4 w-4" />
                                            Waiting for analysis results...
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="bg-secondary/10 p-4 rounded-xl border border-secondary/20">
                                <h4 className="font-semibold mb-2 text-sm text-muted-foreground">Active Subscriptions</h4>
                                <div className="flex flex-wrap gap-2">
                                    <Badge variant="secondary" className="bg-purple-500/20 text-purple-300 hover:bg-purple-500/30">SOL/USD</Badge>
                                    <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 hover:bg-blue-500/30">JUP/USD</Badge>
                                    <Badge variant="secondary" className="bg-orange-500/20 text-orange-300 hover:bg-orange-500/30">BONK/USD</Badge>
                                </div>
                            </div>

                            <div className="mt-8 pt-6 border-t border-border/50">
                                <Button
                                    onClick={fetchReport}
                                    disabled={loading}
                                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                                >
                                    {loading ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                                    Force Refresh
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </div>
    );
};

export default TriggerDashboard;
