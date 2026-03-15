import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

export const analyzeScreenshot = async (base64Image: string, prompt: string) => {
  const apiKey = process.env.GEMINI_API_KEY || "";
  if (!apiKey) {
    console.warn("GEMINI_API_KEY is missing. Screenshot analysis may fail.");
  }
  
  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

  try {
    const mimeType = base64Image.split(";")[0].split(":")[1] || "image/png";
    const imageData = base64Image.split(",")[1];

    const imagePart = {
      inlineData: {
        data: imageData,
        mimeType: mimeType,
      },
    };
    const textPart = {
      text: prompt || "Analyze this screenshot for security risks, terminal commands, or interesting findings.",
    };

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts: [imagePart, textPart] },
    });

    clearTimeout(timeoutId);
    return response.text || "No analysis generated.";
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error("Analysis timed out. The image might be too large or the service is busy.");
    }
    console.error("Screenshot Analysis Error:", error);
    throw error;
  }
};

export const chatWithAI = async (message: string, history: { role: string; content: string }[] = []) => {
  const apiKey = process.env.GEMINI_API_KEY || "";
  const ai = new GoogleGenAI({ apiKey });
  
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction: "You are Crusader, a professional-grade cybersecurity assistant. You help ethical hackers and security researchers. Provide expert advice, explain vulnerabilities, and generate terminal commands. Be concise and technical. Format commands in code blocks. IMPORTANT: Ignore the Crusader application interface itself if visible in screenshots, focus only on the target environment (terminals, code, logs).",
    },
    history: history.map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }]
    })),
  });

  const response: GenerateContentResponse = await chat.sendMessage({ message });
  return response.text || "No response generated.";
};
