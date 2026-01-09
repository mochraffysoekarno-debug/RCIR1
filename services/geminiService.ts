import { GoogleGenAI } from "@google/genai";
import { DashboardData, FilterState } from "../types";

export const generateRciInsight = async (
  data: DashboardData,
  filters: FilterState
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Prepare a concise summary of the data for the prompt
  const lowPerformingProjects = data.projectScores.filter(p => p.score < 2.0).map(p => `${p.name} (${p.score.toFixed(2)})`);
  const lowPerformingParams = data.parameterScores.filter(p => p.score < 2.0).map(p => `${p.name} (${p.score.toFixed(2)})`);
  
  const prompt = `
    Analyze the following Road Condition Index (RCI) data for PT. Bina Sarana Sukses.
    Context:
    - Year: ${filters.year}
    - Month: ${filters.month}
    - Week: ${filters.week}
    - Project Filter: ${filters.project}
    - RCI Scale: 1 (Poor) to 3 (Excellent).
    - Speed Standard: Loaded > 19 km/h, Empty > 24 km/h.

    Data Summary:
    - Project Scores: ${JSON.stringify(data.projectScores)}
    - Parameter Scores: ${JSON.stringify(data.parameterScores)}
    - Average Speeds: ${JSON.stringify(data.speedStats)}

    Task:
    Provide a professional, concise executive summary (max 3 paragraphs). 
    1. Highlight the best and worst performing projects.
    2. Identify critical road parameters that need immediate maintenance (Score < 2.0).
    3. Comment on speed compliance against standards (Loaded 19km/h, Empty 24km/h).
    4. Provide one actionable recommendation.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "No insights generated.";
  } catch (error) {
    console.error("Error generating insight:", error);
    return "Failed to generate AI insights at this time.";
  }
};