
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import type { Task, ChatMessage, GroundingSource } from '../types';

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

// For fast, low-latency suggestions
export const getSmartSuggestion = async (taskTitle: string): Promise<string> => {
  if (!taskTitle.trim()) return "";
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `بناءً على عنوان المهمة التالي: "${taskTitle}"، اقترح وصفاً قصيراً من جملة واحدة أو خطوتين لتنفيذها. اجعل الاقتراح عملياً وموجزاً.`,
      config: {
        temperature: 0.7,
        maxOutputTokens: 100,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Error getting smart suggestion:", error);
    return "حدث خطأ أثناء جلب الاقتراح.";
  }
};

// For chat functionality, with optional search grounding
export const getChatResponse = async (history: ChatMessage[], newMessage: string, useSearch: boolean): Promise<{ text: string, sources: GroundingSource[] }> => {
  const modelName = 'gemini-2.5-flash';
  const chat = ai.chats.create({ 
    model: modelName, 
    history 
  });
  
  try {
    const response = await chat.sendMessage({ 
      message: newMessage,
      config: {
        tools: useSearch ? [{ googleSearch: {} }] : []
      }
    });
    
    const text = response.text;
    const sources: GroundingSource[] = response.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.map((chunk: any) => ({
            uri: chunk.web?.uri,
            title: chunk.web?.title,
        }))
        .filter((s: any) => s.uri && s.title) || [];

    return { text, sources };
  } catch (error) {
    console.error("Error getting chat response:", error);
    return { text: "عفواً، حدث خطأ أثناء معالجة طلبك.", sources: [] };
  }
};

// For complex project analysis
export const analyzeProject = async (tasks: Task[]): Promise<string> => {
  const tasksString = tasks.map(t => `- ${t.title} (${t.completed ? 'مكتملة' : 'غير مكتملة'}): ${t.description}`).join('\n');
  const prompt = `
    أنت محلل مشاريع خبير. قم بتحليل قائمة المهام التالية لمشروع ما وقدم تقريراً موجزاً.
    التقرير يجب أن يتضمن:
    1.  ملخص لحالة المشروع ونسبة الإنجاز.
    2.  تحديد للمخاطر المحتملة أو نقاط الضعف (مثلاً، مهام كثيرة غير مكتملة).
    3.  اقتراحات للخطوات التالية لتحسين الإنتاجية.

    قائمة المهام:
    ${tasksString}

    قدم التقرير باللغة العربية بصيغة Markdown.
    `;
  
  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt
    });
    return response.text;
  } catch (error) {
    console.error("Error analyzing project:", error);
    return "حدث خطأ أثناء تحليل المشروع.";
  }
};

// For editing images with text prompts
export const editImage = async (base64Image: string, mimeType: string, prompt: string): Promise<string | null> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }
    return null;
  } catch (error) {
    console.error("Error editing image:", error);
    return null;
  }
};
