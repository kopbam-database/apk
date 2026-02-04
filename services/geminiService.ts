import { GoogleGenAI } from "@google/genai";
import { Member } from "../types.ts";

export const analyzeCooperativeData = async (members: Member[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const summary = members.map(m => ({
    name: m.nama,
    loan: m.plafon,
    paid: m.jumlah_yang_sudah_terbayar,
    remaining: m.piutang,
    status: m.status_pembayaran
  }));

  const prompt = `Analisis data Koperasi KOPBAM berikut dalam Bahasa Indonesia: ${JSON.stringify(summary.slice(0, 50))}. Berikan ringkasan risiko dan kesehatan finansial.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });
    return response.text || "Gagal menghasilkan analisis.";
  } catch (error) {
    console.error("AI Error:", error);
    return "Terjadi kesalahan AI.";
  }
};