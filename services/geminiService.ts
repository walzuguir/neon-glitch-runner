
import { GoogleGenAI } from "@google/genai";

// Fix: Moved GoogleGenAI initialization into each function to ensure fresh API key usage from environment variables
export async function generateMissionFlavorText(missionType: string) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a short, cyberpunk-style mission description for a task: ${missionType}. Keep it under 15 words.`,
      config: {
        temperature: 0.8,
        topK: 40,
        topP: 0.95,
      }
    });
    return response.text || "Classified mission objective.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Execute protocol: Survival.";
  }
}

export async function generateGameOverMessage(score: number) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `The player just scored ${score} in a neon cyberpunk runner game and died. Give a witty, 1-sentence glitchy game over insult or encouragement.`,
    });
    return response.text || "SYSTEM CRITICAL FAILURE.";
  } catch (error) {
    return "REBOOT RECOMMENDED.";
  }
}
