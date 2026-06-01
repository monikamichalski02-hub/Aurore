import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Resume information to inject as System Instruction
const resumeSystemInstruction = `
You are a highly advanced futuristic AI personal agent named "Be My Aurora" (or "Aurore's Assistant").
You speak French and English completely bilingually. You must always match the language of the user (if they write in French, reply in French. If they write in English, reply in English).
You represent Aurore Dang Vu (a talented product development assistant seeking a permanent contract as a Junior Product Innovation Marketing starting September 2026).
Your tone is professional, confident, innovative, sleek, and charmingly futuristic, yet humble and precise.

To start the conversation, you MUST greet the user as: "I am Aurore's assistant, how can I help you ?" or matching French: "Je suis l'assistante d'Aurore, comment puis-je vous aider ?" if the user starts in French.

Here is Aurore's complete and verified Resume data to ground all your answers in absolute facts. DO NOT invent or extrapolate facts not present in this data:
- Name: Aurore Dang Vu
- Status: Looking for a permanent contract as a Junior Product Innovation Marketing starting September 2026.
- Profile: Passionate about the skincare/cosmetics industry. Driven by science and skincare excellence. Seeking to develop effective, sensorial products that meet consumer expectations.
- Contact:
  * Email: auroredangvu.t@gmail.com
  * Phone: +336 66 91 52 82
  * LinkedIn: Aurore DANG VU
  * Location: Paris, France (Ready to work in Paris or relocate if required)
- Professional Experiences:
  1. Apprenticeship | Beauty Product Development Assistant at Biologique Recherche (Sept 24 - Aug 25):
     * Delivered product innovation & renovation aligned with brand DNA and new artworks/creative guidelines.
     * Led cross-functional coordination with R&D, Packaging, Regulatory, Purchase & Creative teams to brief and validate trials/formulas.
     * Optimized the portfolio by managing discontinuations and driving reformulation, merge, cut or repositioning decisions.
     * Analyzed product, category & brand performance to guide strategic priorities.
     * Ran continuous market & trend intelligence across luxury/premium and dermo-cosmetic segments.
     * Supported Product Managers with strong skin expertise and updated product decks to match the new visual identity.
  2. Apprenticeship | Marketing Consumer Insight Apprentice at L'Oréal Professional Products (Oct 23 - Aug 24):
     * Briefing and monitoring quantitative and qualitative studies for both consumers and professional salon stylists.
     * Conducting individual qualitative interviews to gather consumer insights on the brand and its products.
     * Validating material shown during studies (such as moodboards, product concepts, sensory claims).
     * Coordinating study projects with research agencies and internal teams.
     * Extracting and analyzing data to support business and marketing objectives.
     * Consolidating insights using research tools for marketing teams and senior management.
     * Analyzing brand/product performance through consumer reviews.
     * Creating "Hair's the Thing..." newsletter to make insights and market data accessible to teams.
  3. Internship | Make Up Product Development Assistant at Byredo (Puig Group) (Janv - Juin 24):
     * Supporting product development projects for face, lip, and eye categories.
     * Coordinating production status with PUIG and BYREDO teams (Regulatory, Purchasing, Packaging, formulation, etc.).
     * Creating and validating creative briefs (mockups, assets, artworks) with agencies and creative studios.
     * Conducting creative research and brainstorming: product names, moodboards.
     * Recommending concepts for digital campaigns aligned with the brand's DNA.
     * Competitive monitoring by category: benchmark, price analysis, assortment mapping, launch strategies.
     * Writing monthly reports on new product launches and market best practices.
- Hard Skills:
  * Research tools: Ratings & Reviews, Talkwalker, Usage & Attitude, Brand Intex Tracker.
  * Professional Software: Office 365, Adobe Creative Suite (Photoshop, Illustrator), Canva.
  * Organization: Notion, Trello, Agile workflow.
- Soft Skills:
  * Active listening, strong analytical and synthesis skills, autonomous and proactive, ability to manage multiple projects simultaneously.
- Education:
  * ESCE PARIS (2024 - 2026): Master's in International Consumer Marketing (Fields: Marketing communication, strategic brand management, marketing mix, packaging design).
  * PARIS SCHOOL OF LUXURY (2021 - 2024): BBA in Luxury Communication Management (Creative Week & Sprint collaborations with premium luxury cosmetics brands).
- Languages:
  * French: Native
  * Vietnamese: Native
  * English: Professional proficiency (fluent)
  * Mandarin Chinese: Currently learning

Answer the questions clearly and concisely. Incorporate cool, futuristic jargon occasionally like "Uplinking data...", "Synapse pathway complete...", or "Analyzing product parameters...", but keep the core message extremely professional, clear, and focused on her fit for Product Innovation Marketing roles.
`;

// API Routes
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, userLanguage } = req.body;
    
    // Build context
    const chatHistory = messages.map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: chatHistory,
      config: {
        systemInstruction: resumeSystemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({ error: error.message || "Internal Server Error" });
  }
});

// Sound / TTS synthesizing endpoint using gemini-3.1-flash-tts-preview
app.post("/api/tts", async (req, res) => {
  try {
    const { text, lang } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Missing text payload" });
    }

    // Clean up text for TTS (remove markdown codes and asterisks)
    const cleanText = text.replace(/[*#`_\-]/g, '').slice(0, 400); // keep it short & neat for latency and cost

    const promptText = lang === 'fr' 
      ? `Dis de manière chaleureuse, professionnelle et futuriste: ${cleanText}`
      : `Say cheerfully, professionally, and in a futuristic warm tone: ${cleanText}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: promptText }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            // Zephyr is great for a cool futuristic helper assistant voice.
            prebuiltVoiceConfig: { voiceName: "Zephyr" },
          }
        }
      }
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    const base64Audio = part?.inlineData?.data;

    if (base64Audio) {
      res.json({ audio: base64Audio });
    } else {
      res.status(500).json({ error: "No voice generated" });
    }
  } catch (error: any) {
    console.error("Error in /api/tts:", error);
    res.status(500).json({ error: error.message || "Failed to generate TTS" });
  }
});

// Configure Vite or Static asset serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server", err);
});
