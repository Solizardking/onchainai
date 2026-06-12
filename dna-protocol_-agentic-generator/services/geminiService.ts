
import { DnaResult } from "../types";

const BACKEND_URL = "http://localhost:5001/api";

export async function generateAndAnalyzeDna(seed: string): Promise<DnaResult> {
  try {
    const response = await fetch(`${BACKEND_URL}/generate-dna`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sequence: seed }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate DNA");
    }

    return await response.json();
  } catch (error) {
    console.error("Backend API Error:", error);
    throw error;
  }
}
