
import { GoogleGenAI, Type } from "@google/genai";
import { GeminiAdvice, ChatMessage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getDailyAdvice = async (daysRemaining: number): Promise<GeminiAdvice> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `The student has ${daysRemaining} days remaining for their GCE Advanced Level (A/L) 2026 examination in Sri Lanka. Provide a short, highly motivating, and practical piece of advice tailored to a student who still has significant time but needs to build a strong foundation.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            category: { 
              type: Type.STRING,
              enum: ['motivation', 'study-tip', 'exam-strategy']
            }
          },
          required: ["title", "content", "category"]
        }
      },
    });

    return JSON.parse(response.text.trim()) as GeminiAdvice;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      title: "Keep Pushing Forward!",
      content: "Consistency is the key to mastering A/L. Small daily steps lead to massive success in 2026.",
      category: "motivation"
    };
  }
};

export const chatWithStudyBuddy = async (history: ChatMessage[], prompt: string): Promise<string> => {
  try {
    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: "You are 'A-Level Buddy', a supportive AI tutor for Sri Lankan GCE A/L students (2026 Batch). Help them with study plans, subject explanations, and motivation. Keep responses concise and formatted for a small chat window. Use Sri Lankan context where appropriate.",
      }
    });
    
    // We send just the latest message for simplicity in this implementation
    const result = await chat.sendMessage({ message: prompt });
    return result.text || "I'm processing that. One moment...";
  } catch (error) {
    console.error("Chat Error:", error);
    return "Connection to the study brain interrupted. Try again in a bit!";
  }
};

export interface ExamNews {
  text: string;
  sources: { uri: string; title: string }[];
  verifiedDate?: string; 
  isConfirmed: boolean;
}

export const fetchLatestExamNews = async (): Promise<ExamNews> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: "Search for the GCE A/L 2026 official examination schedule from the Department of Examinations Sri Lanka (doenets.lk). Focus strictly on the 2026 academic cycle.",
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => ({
        uri: chunk.web?.uri,
        title: chunk.web?.title
      }))
      .filter((s: any) => s.uri && s.title) || [];

    const text = response.text || "";
    const isConfirmed = text.includes("2026") && (text.toLowerCase().includes("confirmed") || text.toLowerCase().includes("officially announced"));

    return {
      text: text || "Scanning official government portals strictly for the 2026 A/L schedule...",
      sources: sources.slice(0, 4),
      isConfirmed
    };
  } catch (error) {
    console.error("Failed to fetch exam news:", error);
    return {
      text: "Unable to reach official servers. Please check doenets.lk directly.",
      sources: [{ uri: "https://www.doenets.lk", title: "Department of Examinations Sri Lanka" }],
      isConfirmed: false
    };
  }
};
