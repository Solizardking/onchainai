import { logger, schedules } from "@trigger.dev/sdk/v3";
import WebSocket from "ws";

// Configuration
const BIRDEYE_API_KEY = process.env.BIRDEYE_API_KEY;
if (!BIRDEYE_API_KEY) {
    throw new Error("BIRDEYE_API_KEY environment variable is required");
}
const BIRDEYE_WSS_URL = `wss://public-api.birdeye.so/socket/solana?x-api-key=${BIRDEYE_API_KEY}`;
const SCAN_DURATION_MS = 10000; // Listen for 10 seconds per run

// Tokens to track (SOL, JUP, BONK)
const TOKENS = {
    SOL: "So11111111111111111111111111111111111111112",
    JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    BONK: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"
};

interface PriceData {
    o: number;
    h: number;
    l: number;
    c: number;
    v: number;
    symbol: string;
    address: string;
    unixTime: number;
}

interface BirdeyeMessage {
    type: string;
    data: PriceData | any;
}

interface QualityMetrics {
    overall_score: number;
    solana_relevance: number;
}

interface AnalysisResult {
    quality_metrics: QualityMetrics;
    recommendations: string[];
}

export const solanaMarketScanner = schedules.task({
    id: "solana-market-scanner",
    cron: "*/10 * * * *", // Every 10 minutes
    maxDuration: 300,
    run: async (payload, { ctx }) => {
        logger.log("Starting Real-Time Solana Market Scanner (Birdeye WS)...");

        const collectedData: Record<string, PriceData> = {};

        // 1. Fetch Real-Time Data via WebSocket
        await new Promise<void>((resolve, reject) => {
            const ws = new WebSocket(BIRDEYE_WSS_URL);

            ws.on("open", () => {
                logger.log("Connected to Birdeye WebSocket");

                // Subscribe to prices for our tokens
                // Using complex query to get all in one go if possible, or multiple simple ones.
                // Let's use multiple simple subscriptions for reliability as per example 1.

                Object.entries(TOKENS).forEach(([symbol, address]) => {
                    const subMsg = {
                        type: "SUBSCRIBE_PRICE",
                        data: {
                            queryType: "simple",
                            chartType: "1m",
                            address: address,
                            currency: "usd"
                        }
                    };
                    ws.send(JSON.stringify(subMsg));
                    logger.log(`Subscribed to ${symbol}`);
                });
            });

            ws.on("message", (data: WebSocket.Data) => {
                try {
                    const msg = JSON.parse(data.toString()) as BirdeyeMessage;
                    if (msg.type === "PRICE_DATA" && msg.data) {
                        const pData = msg.data as PriceData;
                        // Find symbol from address
                        const symbol = Object.keys(TOKENS).find(key => TOKENS[key as keyof typeof TOKENS] === pData.address) || "UNKNOWN";
                        collectedData[symbol] = pData;
                        logger.log(`Received update for ${symbol}: $${pData.c}`);
                    }
                } catch (err) {
                    // Ignore parse errors (ping/pong etc)
                }
            });

            ws.on("error", (err) => {
                logger.error("WebSocket Error", { error: err.message });
            });

            // Close after duration
            setTimeout(() => {
                logger.log("Scan duration ended. Closing WebSocket.");
                ws.close();
                resolve();
            }, SCAN_DURATION_MS);
        });

        const symbolsFound = Object.keys(collectedData);
        if (symbolsFound.length === 0) {
            logger.warn("No market data received in this scan window.");
            return;
        }

        // 2. Format Report
        const reportContent = `
      REAL-TIME SOLANA MARKET REPORT - ${new Date().toISOString()}
      Source: Birdeye WebSocket (Live)
      
      Captured Market Data (1m OHLCV):
      ${symbolsFound.map(sym => {
            const d = collectedData[sym];
            return `- ${sym}: $${d.c} (Vol: ${d.v.toFixed(2)}) [High: ${d.h}, Low: ${d.l}]`;
        }).join('\n')}
      
      Analysis Request:
      Analyze these live token metrics using your Solana tools. Verify if these price movements correlate with any recent on-chain events or news via Google Grounding.
    `;

        logger.log("Generated Real-Time Report", { content: reportContent });

        // 3. Send to On-Chain AI Protocol
        const backendUrl = "http://127.0.0.1:5001/api/data/quality-analysis";

        try {
            const response = await fetch(backendUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    content: reportContent,
                    filename: `live_market_scan_${Date.now()}.txt`,
                    metadata: {
                        source: "birdeye_websocket",
                        type: "realtime_market_scan"
                    }
                }),
            });

            if (!response.ok) {
                throw new Error(`Backend responded with ${response.status}: ${await response.text()}`);
            }

            const result = await response.json() as AnalysisResult;

            logger.log("AI Analysis Complete", {
                score: result.quality_metrics.overall_score,
                metrics: result.quality_metrics,
                recommendations: result.recommendations
            });

        } catch (error) {
            if (error instanceof Error) {
                logger.error("Failed to analyze market data", { error: error.message });
            } else {
                logger.error("Failed to analyze market data", { error: String(error) });
            }
        }
    },
});
