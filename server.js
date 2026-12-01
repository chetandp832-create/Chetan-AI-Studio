// CHETAN AI STUDIO
// MULTI-AGENT AI BACKEND

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

dotenv.config();

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;

// GEMINI AGENT DATABASE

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

// AGENT INFORMATION

const agentDescriptions = {
    "app-creator": "App planning and creation",
    "app-engineer": "App coding and development",
    "game-creator": "Game planning and design",
    "game-engineer": "Game programming",
    "web-designer": "Website design",
    "web-developer": "Website development",
    "bug-detector": "Finding software bugs",
    "bug-solver": "Fixing software bugs",
    "ui-designer": "User interface design",
    "ux-expert": "User experience",
    "ai-architect": "AI system architecture",
    "ai-programmer": "AI programming",
    "android-builder": "Android application development",
    "apk-tester": "Android application testing"
};

// GEMINI CONNECTION

let GoogleGenAI;

async function getAI() {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API Key is missing");
    }

    if (!GoogleGenAI) {
        const sdk = await import("@google/genai");
        GoogleGenAI = sdk.GoogleGenAI;
    }

    return new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    });
}

// READ AGENT INSTRUCTIONS

function getAgentInstructions(agentId) {
    const file = agents[agentId];

    if (!file) {
        throw new Error("Invalid Agent");
    }

    const filePath = path.join(__dirname, file);

    if (!fs.existsSync(filePath)) {
        throw new Error("Agent instruction file missing: " + file);
    }

    return fs.readFileSync(filePath, "utf8");
}

// MAIN AI MANAGER

async function selectAgent(ai, message) {

    const managerInstructions =
        getAgentInstructions("main-ai-manager");

    const availableAgents =
        Object.entries(agentDescriptions)
        .map(([id, description]) =>
            `${id}: ${description}`
        )
        .join("\n");

    const prompt = `
${managerInstructions}

You are the Main AI Manager of Chetan AI Studio.

Choose the single most suitable specialist agent
for the user's request.

Available agents:

${availableAgents}

User request:
${message}

Return ONLY the selected agent ID.
Do not return explanations.
`;

    const result = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: prompt
    });

    const answer = (result.text || "").trim();

    const selectedAgent = Object.keys(agentDescriptions)
        .find(id => answer.includes(id));

    return selectedAgent || "main-ai-manager";
}

// CHAT HISTORY

function prepareHistory(history) {

    if (!Array.isArray(history)) {
        return [];
    }

    return history.slice(-10).map(item => ({
        role: item.role === "model" ? "model" : "user",
        parts: [{
            text: String(item.text || "").slice(0, 5000)
        }]
    })).filter(item => item.parts[0].text.trim());
}

// HEALTH CHECK

app.get("/api/health", (req, res) => {

    res.json({
        success: true,
        message: "Chetan AI Studio Backend is running!",
        totalAgents: Object.keys(agents).length
    });

});

// GET ALL AGENTS

app.get("/api/agents", (req, res) => {

    const agentList = Object.keys(agents).map(id => ({
        id,
        file: agents[id],
        description: agentDescriptions[id] || "Main AI Manager"
    }));

    res.json({
        success: true,
        totalAgents: agentList.length,
        agents: agentList
    });

});

// MAIN AI CHAT

app.post("/api/chat", async (req, res) => {

    try {

        const { message, agentId, history } = req.body;

        if (!message || typeof message !== "string" ||
            !message.trim()) {

            return res.status(400).json({
                success: false,
                error: "Please enter a message"
            });

        }

        if (message.length > 10000) {

            return res.status(400).json({
                success: false,
                error: "Message is too long"
            });

        }

        const ai = await getAI();

        let selectedAgent;

        // AUTO AGENT SELECTION

        if (!agentId || agentId === "auto" ||
            agentId === "main-ai-manager") {

            selectedAgent = await selectAgent(ai, message);

        } else {

            if (!agents[agentId]) {

                return res.status(400).json({
                    success: false,
                    error: "Invalid AI Agent"
                });

            }

            selectedAgent = agentId;

        }

        // LOAD SPECIALIST INSTRUCTIONS

        const instructions =
            getAgentInstructions(selectedAgent);

        // BUILD CONVERSATION

        const contents = [
            ...prepareHistory(history),
            {
                role: "user",
                parts: [{ text: message }]
            }
        ];

        // GENERATE AI RESPONSE

        const response = await ai.models.generateContent({

            model: process.env.GEMINI_MODEL ||
                "gemini-2.5-flash",

            contents: contents,

            config: {
                systemInstruction: instructions
            }

        });

        res.json({

            success: true,

            agent: selectedAgent,

            agentName: selectedAgent
                .replace(/-/g, " ")
                .toUpperCase(),

            reply: response.text || "No response received."

        });

    } catch (error) {

        console.error("AI ERROR:", error.message);

        res.status(500).json({

            success: false,

            error: error.message === "Gemini API Key is missing"
                ? error.message
                : "AI request failed. Check server logs and try again."

        });

    }

});

// START SERVER

app.listen(PORT, () => {

    console.log(
        `Chetan AI Studio running on port ${PORT}`
    );

});
