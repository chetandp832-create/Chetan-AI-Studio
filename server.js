// CHETAN AI STUDIO - BACKEND SERVER

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

dotenv.config();

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:3000"
}));

app.use(express.json({ limit: "10mb" }));

app.use(express.static(__dirname));
const PORT = process.env.PORT || 3000;

// AI AGENT FILES
const agents = {
    "main-ai-manager": "main_ai_manager.txt",
    "app-creator": "app_creator_ai.txt",
    "app-engineer": "app_engineer_ai.txt",
    "game-creator": "game_creator_ai.txt",
    "game-engineer": "game_engineer_ai.txt",
    "web-designer": "web_designer_ai.txt",
    "web-developer": "web_developer_ai.txt",
    "bug-detector": "bug_detector_ai.txt",
    "bug-solver": "bug_solver_ai.txt",
    "ui-designer": "ui_designer_ai.txt",
    "ux-expert": "ux_expert_ai.txt",
    "ai-architect": "ai_architect_ai.txt",
    "ai-programmer": "ai_programmer_ai.txt",
    "android-builder": "android_builder_ai.txt",
    "apk-tester": "apk_tester_ai.txt"
};

// SERVER STATUS
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Chetan AI Studio Backend is running!"
    });
});

// GET ALL AGENTS
app.get("/api/agents", (req, res) => {
    const agentList = Object.keys(agents).map(id => ({
        id,
        file: agents[id]
    }));

    res.json({
        totalAgents: agentList.length,
        agents: agentList
    });
});

// AI CHAT
app.post("/api/chat", async (req, res) => {
    try {
        const { agentId, message } = req.body;

        if (!agentId || !agents[agentId]) {
            return res.status(400).json({
                error: "Invalid AI Agent"
            });
        }

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Please enter a message"
            });
        }

        if (message.length > 10000) {
            return res.status(400).json({
                error: "Message is too long"
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(503).json({
                error: "Gemini API Key is not configured"
            });
        }

        const promptPath = path.join(__dirname, agents[agentId]);

        if (!fs.existsSync(promptPath)) {
            return res.status(500).json({
                error: "Agent instruction file not found"
            });
        }

        const systemInstruction = fs.readFileSync(
            promptPath,
            "utf8"
        );

        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        const response = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
            contents: message,
            config: {
                systemInstruction: systemInstruction
            }
        });

        res.json({
            success: true,
            agent: agentId,
            reply: response.text
        });

    } catch (error) {
        console.error("AI Error:", error.message);

        res.status(500).json({
            error: "AI request failed. Please try again."
        });
    }
});

// START SERVER
app.listen(PORT, () => {
    console.log(
        `Chetan AI Studio running on port ${PORT}`
    );
});
