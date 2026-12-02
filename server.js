// ==========================================
// CHETAN AI STUDIO
// MULTI AGENT AI BACKEND
// ==========================================

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

dotenv.config();

const app = express();

app.use(cors());

app.use(express.json({
    limit: "10mb"
}));

app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;

const MODEL=
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";


// ==========================================
// 15 AI AGENTS DATABASE
// ==========================================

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


// ==========================================
// AGENT DESCRIPTIONS
// ==========================================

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
    "android-builder": "Android development",
    "apk-tester": "Android application testing"
};


// ==========================================
// GEMINI CONNECTION
// ==========================================

let aiClient = null;

async function getAI() {

    if (!process.env.GEMINI_API_KEY) {
        throw new Error(
            "GEMINI_API_KEY is missing in Render Environment"
        );
    }

    if (!aiClient) {

        console.log("Loading Gemini SDK...");

        const sdk = await import("@google/genai");

        if (!sdk.GoogleGenAI) {
            throw new Error(
                "GoogleGenAI SDK class not found"
            );
        }

        aiClient = new sdk.GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        console.log("Gemini SDK loaded successfully");
    }

    return aiClient;
}


// ==========================================
// READ AGENT INSTRUCTIONS
// ==========================================

function getAgentInstructions(agentId) {

    const file = agents[agentId];

    if (!file) {
        throw new Error(
            "Invalid Agent: " + agentId
        );
    }

    const filePath = path.join(__dirname, file);

    if (!fs.existsSync(filePath)) {
        throw new Error(
            "Agent instruction file missing: " + file
        );
    }

    return fs.readFileSync(filePath, "utf8");
}


// ==========================================
// MAIN AI MANAGER
// ==========================================

async function selectAgent(ai, message) {

    console.log("Main AI Manager started");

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

Choose the best specialist for the user's request.

Available Agents:

${availableAgents}

User Request:
${message}

Return ONLY one agent ID from the available list.
Do not explain your choice.
`;

    const result = await ai.models.generateContent({

        model: MODEL,

        contents: prompt

    });

    const answer = (result.text || "")
        .trim()
        .toLowerCase();

    console.log("Manager selected:", answer);

    const selectedAgent =
        Object.keys(agentDescriptions)
        .find(id => answer.includes(id));

    if (!selectedAgent) {

        console.log(
            "No specialist matched. Using Main AI Manager."
        );

        return "main-ai-manager";
    }

    return selectedAgent;
}


// ==========================================
// CHAT HISTORY
// ==========================================

function prepareHistory(history) {

    if (!Array.isArray(history)) {
        return [];
    }

    return history.slice(-10)
        .map(item => ({

            role: item.role === "model"
                ? "model"
                : "user",

            parts: [{
                text: String(item.text || "")
                    .slice(0, 5000)
            }]

        }))
        .filter(item =>
            item.parts[0].text.trim()
        );
}


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {

    res.json({

        success: true,

        message: "Chetan AI Studio Backend is running!",

        totalAgents: Object.keys(agents).length,

        geminiConfigured:
            Boolean(process.env.GEMINI_API_KEY),

        model: MODEL

    });

});


// ==========================================
// GET ALL AGENTS
// ==========================================

app.get("/api/agents", (req, res) => {

    const agentList =
        Object.keys(agents).map(id => ({

            id,

            file: agents[id],

            description:
                agentDescriptions[id] || "Main AI Manager"

        }));

    res.json({

        success: true,

        totalAgents: agentList.length,

        agents: agentList

    });

});


// ==========================================
// CHAT API
// ==========================================

app.post("/api/chat", async (req, res) => {

    console.log("--------------------------------");

    console.log("New Chat Request Received");

    try {

        const {
            message,
            agentId,
            history
        } = req.body || {};


        // CHECK MESSAGE

        if (
            !message ||
            typeof message !== "string" ||
            !message.trim()
        ) {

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


        console.log("Message received:", message.slice(0, 100));


        // CONNECT GEMINI

        console.log("Connecting to Gemini...");

        const ai = await getAI();


        // SELECT AGENT

        let selectedAgent;

        if (
            !agentId ||
            agentId === "auto" ||
            agentId === "main-ai-manager"
        ) {

            selectedAgent =
                await selectAgent(ai, message);

        } else {

            if (!agents[agentId]) {

                return res.status(400).json({

                    success: false,

                    error: "Invalid AI Agent"

                });

            }

            selectedAgent = agentId;

        }


        console.log(
            "Final Agent:",
            selectedAgent
        );


        // LOAD INSTRUCTIONS

        const instructions =
            getAgentInstructions(selectedAgent);


        // BUILD HISTORY

        const contents = [

            ...prepareHistory(history),

            {

                role: "user",

                parts: [{
                    text: message
                }]

            }

        ];


        // GENERATE RESPONSE

        console.log("Sending request to Gemini...");

        const response =
            await ai.models.generateContent({

                model: MODEL,

                contents: contents,

                config: {

                    systemInstruction: instructions

                }

            });


        const reply = response.text;

        if (!reply) {

            throw new Error(
                "Gemini returned an empty response"
            );

        }


        console.log("Gemini response received successfully");


        // SEND RESPONSE

        res.json({

            success: true,

            agent: selectedAgent,

            agentName: selectedAgent
                .replace(/-/g, " ")
                .toUpperCase(),

            reply: reply

        });


    } catch (error) {

        // DETAILED SERVER ERROR

        console.error("========== AI ERROR ==========");

        console.error("Error Name:", error.name);

        console.error("Error Message:", error.message);

        console.error("Error Stack:", error.stack);

        console.error("==============================");


        // SAFE ERROR MESSAGE

        let safeMessage = String(error.message || "Unknown error");

        if (process.env.GEMINI_API_KEY) {

            safeMessage = safeMessage.replace(
                new RegExp(
                    process.env.GEMINI_API_KEY,
                    "g"
                ),
                "[REDACTED]"
            );

        }


        res.status(500).json({

            success: false,

            error: "AI request failed",

            details: safeMessage

        });

    }

});


// ==========================================
// SERVER START
// ==========================================

app.listen(PORT, () => {

    console.log(
        "================================"
    );

    console.log(
        "CHETAN AI STUDIO IS RUNNING"
    );

    console.log(
        "Port:", PORT
    );

    console.log(
        "Total Agents:", Object.keys(agents).length
    );

    console.log(
        "Gemini Model:", MODEL
    );

    console.log(
        "Gemini API Key Present:",
        Boolean(process.env.GEMINI_API_KEY)
    );

    console.log(
        "================================"
    );

});
