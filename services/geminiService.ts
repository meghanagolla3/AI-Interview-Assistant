import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { Difficulty, Score } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const model = 'gemini-2.5-flash';

export const parseResume = async (resumeBase64: string, mimeType: string): Promise<{ name: string; email: string; phone: string }> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: resumeBase64,
            },
          },
          {
            text: "Extract the full name, email address, and phone number from this resume. If any field is not found, return an empty string for that field.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Candidate's full name" },
            email: { type: Type.STRING, description: "Candidate's email address" },
            phone: { type: Type.STRING, description: "Candidate's phone number" },
          },
          required: ["name", "email", "phone"],
        },
      },
    });
    const jsonText = response.text.trim();
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Error parsing resume:", error);
    return { name: "", email: "", phone: "" };
  }
};

export const generateQuestion = async (difficulty: Difficulty): Promise<string> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents: `Generate one ${difficulty} level interview question for a full-stack developer role with experience in React and Node.js. The question should be concise and technical.`,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Error generating question:", error);
    return "Error: Could not generate a question. Please try again.";
  }
};

export const evaluateAnswer = async (question: string, answer: string): Promise<Omit<Score, 'questionIndex'>> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents: `Question: "${question}"\nCandidate's Answer: "${answer}"\n\nEvaluate the candidate's answer. Provide a score from 1 to 10 and a single sentence of constructive feedback.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: "Score from 1 to 10" },
            feedback: { type: Type.STRING, description: "A single sentence of feedback" },
          },
          required: ["score", "feedback"],
        },
      },
    });
    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);
    return {
      score: Math.max(1, Math.min(10, result.score || 1)),
      feedback: result.feedback || "No feedback provided."
    };
  } catch (error) {
    console.error("Error evaluating answer:", error);
    return { score: 1, feedback: "Error evaluating the answer." };
  }
};


export const generateFinalSummary = async (scores: Score[], chatHistory: any[]): Promise<{ finalScore: number, summary: string }> => {
    try {
        const scoresSummary = scores.map(s => `Question ${s.questionIndex + 1}: ${s.score}/10`).join(', ');
        const prompt = `Based on the following interview scores (${scoresSummary}) and chat history, calculate a final weighted score out of 100 and write a 2-3 sentence summary of the candidate's performance. Focus on their technical communication and problem-solving skills demonstrated in their answers.`;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        finalScore: { type: Type.INTEGER, description: "Final score out of 100" },
                        summary: { type: Type.STRING, description: "2-3 sentence performance summary" },
                    },
                    required: ["finalScore", "summary"],
                },
            },
        });
        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText);
        return {
            finalScore: result.finalScore || 0,
            summary: result.summary || "Could not generate a summary."
        };
    } catch (error) {
        console.error("Error generating final summary:", error);
        const averageScore = scores.reduce((acc, s) => acc + s.score, 0) / scores.length;
        return {
            finalScore: Math.round(averageScore * 10),
            summary: "An error occurred while generating the performance summary."
        };
    }
};
