import { ChatGroq } from "@langchain/groq";

function getModel() {
  return new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    temperature: 0.3, // Low temperature for more deterministic summaries
  });
}

/**
 * Finds a key in the row data, case-insensitive, ignoring underscores/spaces.
 */
function findValue(row: Record<string, string>, target: string): string | undefined {
  const targetClean = target.toLowerCase().replace(/[_ ]/g, "");
  for (const [key, val] of Object.entries(row)) {
    if (key.toLowerCase().replace(/[_ ]/g, "") === targetClean) {
      return val;
    }
  }
  return undefined;
}

export async function generateAiSummary(row: Record<string, string>): Promise<string> {
  // Extract whatever fields might exist in the row
  const totalCO2e = findValue(row, "TotalCO2e") || findValue(row, "Total_CO2e") || findValue(row, "Total");
  const mainContributor = findValue(row, "MainContributor") || findValue(row, "Main_Contributor") || findValue(row, "DominantCategory");
  
  // Build a string representing the available data in the row
  const dataPairs = Object.entries(row)
    .filter(([key, val]) => val && val.trim() !== "" && key.toLowerCase().replace(/[_ ]/g, "") !== "aisummary")
    .map(([key, val]) => `${key}: ${val}`)
    .join(", ");

  try {
    const model = getModel();
    
    const prompt = `You are a carbon footprint analyst. Here is a single user's dataset row:
${dataPairs}

Write a 1-2 sentence plain-English summary of this person's footprint. 
First, identify the total emissions and the biggest driver (mentioning the specific value, like "car travel (500 km)").
Second, offer one specific, actionable tip to reduce their emissions based on that main contributor.
Make it read naturally like this example: "This user's footprint is driven mainly by car travel (500 km), contributing the largest share of their 20 kg CO2e total. Switching even a portion of that to public transport would meaningfully reduce their emissions."
Return ONLY the summary text, with no markdown, preamble, or quotes. Keep it brief.`;

    const response = await model.invoke(prompt);
    let summary = typeof response.content === "string" 
      ? response.content 
      : JSON.stringify(response.content);
      
    // Cleanup quotes if they were added
    summary = summary.replace(/^["']|["']$/g, '').trim();
    
    if (summary) {
      return summary;
    }
    throw new Error("Empty response from LLM");
  } catch (err) {
    console.error("Failed to generate AI summary, using fallback.", err);
    
    // Fallback template
    if (totalCO2e && mainContributor) {
      return `Total footprint is ${totalCO2e} kg CO2e, primarily driven by ${mainContributor}.`;
    } else if (totalCO2e) {
      return `Total footprint is ${totalCO2e} kg CO2e.`;
    }
    return "Summary unavailable.";
  }
}
