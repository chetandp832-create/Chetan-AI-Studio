// ============================================
// CHETAN AI STUDIO - COMPLETE BACKEND
// 15 AI AGENTS + LARGE CODE + SCREENSHOT SUPPORT
// ============================================

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

dotenv.config();

const app = express();

// ============================================
// SERVER SETTINGS
// ============================================

const PORT = process.env.PORT || 3000;

const MAX_MESSAGE_LENGTH = 200000;

const MAX_IMAGES = 20;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_IMAGE_SIZE = 200 * 1024 * 1024;

// JSON request limit
app.use(express.json({
    limit: "300mb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "300mb"
}));

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true
}));

app.use(express.static(__dirname));

// ============================================
// GEMINI SETTINGS
// ============================================

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const GEMINI_MODEL =
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

let genAI = null;

async function getAI() {

    if (!GEMINI_API_KEY) {
        throw new Error(
            "GEMINI_API_KEY is missing in Render Environment"
        );
    }

    if (!genAI) {
        const { GoogleGenAI } = await import("@google/genai");

        genAI = new GoogleGenAI({
            apiKey: GEMINI_API_KEY
        });
    }

    return genAI;
}

// ============================================
// 15 AI AGENTS
// ============================================

const agents = {

    "main-ai-manager": {
        name: "Main AI Manager",
        file: "main_ai_manager.txt"
    },

    "app-creator": {
        name: "App Creator AI",
        file: "app_creator_ai.txt"
    },

    "app-engineer": {
        name: "App Engineer AI",
        file: "app_engineer_ai.txt"
    },

    "game-creator": {
        name: "Game Creator AI",
        file: "game_creator_ai.txt"
    },

    "game-engineer": {
        name: "Game Engineer AI",
        file: "game_engineer_ai.txt"
    },

    "web-designer": {
        name: "Web Designer AI",
        file: "web_designer_ai.txt"
    },

    "web-developer": {
        name: "Web Developer AI",
        file: "web_developer_ai.txt"
    },

    "bug-detector": {
        name: "Bug Detector AI",
        file: "bug_detector_ai.txt"
    },

    "bug-solver": {
        name: "Bug Solver AI",
        file: "bug_solver_ai.txt"
    },

    "ui-designer": {
        name: "UI Designer AI",
        file: "ui_designer_ai.txt"
    },

    "ux-expert": {
        name: "UX Expert AI",
        file: "ux_expert_ai.txt"
    },

    "ai-architect": {
        name: "AI Architect",
        file: "ai_architect_ai.txt"
    },

    "ai-programmer": {
        name: "AI Programmer",
        file: "ai_programmer_ai.txt"
    },

    "android-builder": {
        name: "Android Builder AI",
        file: "android_builder_ai.txt"
    },

    "apk-tester": {
        name: "APK Tester AI",
        file: "apk_tester_ai.txt"
    }

};

// ============================================
// AGENT INSTRUCTIONS
// ============================================

function getAgentInstructions(agentId) {

    const agent = agents[agentId];

    if (!agent) {
        throw new Error("Invalid AI agent selected");
    }

    const filePath = path.join(
        __dirname,
        agent.file
    );

    if (!fs.existsSync(filePath)) {
        throw new Error(
            "Agent instruction file missing: " + agent.file
        );
    }

    return fs.readFileSync(filePath, "utf8");
}

// ============================================
// HEALTH CHECK
// ============================================

app.get("/api/health", (req, res) => {

    res.json({

        success: true,

        message: "Chetan AI Studio Backend is running!",

        totalAgents: Object.keys(agents).length,

        geminiConfigured: Boolean(GEMINI_API_KEY),

        model: GEMINI_MODEL,

        imageSupport: true,

        maxMessageCharacters: MAX_MESSAGE_LENGTH,

        maxImages: MAX_IMAGES,

        maxImageSizeMB: 10,

        maxTotalImageSizeMB: 200,

        maxRequestSizeMB: 300

    });

});

// ============================================
// GET ALL AGENTS
// ============================================

app.get("/api/agents", (req, res) => {

    const list = Object.entries(agents).map(
        ([id, agent]) => ({
            id,
            name: agent.name
        })
    );

    res.json({

        success: true,

        totalAgents: list.length,

        agents: list

    });

});

// ============================================
// HISTORY MANAGEMENT
// ============================================

function prepareHistory(history, currentMessage) {

    if (!Array.isArray(history)) {
        return [];
    }

    // Large code messages ke liye history kam rakhenge
    const isLargeMessage = currentMessage.length > 50000;

    const maxHistory = isLargeMessage ? 2 : 10;

    const selectedHistory = history.slice(-maxHistory);

    return selectedHistory
        .filter(item =>
            item &&
            ["user", "model"].includes(item.role) &&
            typeof item.content === "string"
        )
        .map(item => ({

            role: item.role,

            parts: [{
                text: item.content.slice(-5000)
            }]

        }));

}

// ============================================
// IMAGE VALIDATION
// ============================================

function prepareImages(images) {

    if (!images) {
        return {
            parts: [],
            totalSize: 0
        };
    }

    if (!Array.isArray(images)) {
        throw new Error("Images must be an array");
    }

    if (images.length > MAX_IMAGES) {
        throw new Error(
            "Maximum 20 screenshots allowed at one time"
        );
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    let totalSize = 0;

    const parts = [];

    for (const image of images) {

        if (
            !image ||
            typeof image.data !== "string" ||
            !image.mimeType
        ) {
            throw new Error("Invalid image data");
        }

        if (!allowedTypes.includes(image.mimeType)) {
            throw new Error(
                "Only PNG, JPEG and WEBP images are allowed"
            );
        }

        const base64 = image.data.replace(
            /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
            ""
        );

        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
            throw new Error("Invalid Base64 image");
        }

        const imageSize = Math.floor(
            (base64.length * 3) / 4
        );

        if (imageSize > MAX_IMAGE_SIZE) {
            throw new Error(
                "Each screenshot must be 10 MB or smaller"
            );
        }

        totalSize += imageSize;

        if (totalSize > MAX_TOTAL_IMAGE_SIZE) {
            throw new Error(
                "Total screenshot size cannot exceed 200 MB"
            );
        }

        parts.push({

            inlineData: {
                mimeType: image.mimeType,
                data: base64
            }

        });

    }

    return {
        parts,
        totalSize
    };

}

// ============================================
// MAIN CHAT API
// ============================================

app.post("/api/chat", async (req, res) => {

    try {

        const {
            agentId,
            message,
            history,
            images
        } = req.body || {};

        // ------------------------------------
        // MESSAGE VALIDATION
        // ------------------------------------

        if (
            !message ||
            typeof message !== "string"
        ) {

            return res.status(400).json({

                success: false,

                error: "Please enter a message"

            });

        }

        if (message.length > MAX_MESSAGE_LENGTH) {

            return res.status(413).json({

                success: false,

                error: "Message limit is 200000 characters"

            });

        }

        // ------------------------------------
        // AGENT VALIDATION
        // ------------------------------------

        const selectedAgent =
            agentId || "main-ai-manager";

        if (!agents[selectedAgent]) {

            return res.status(400).json({

                success: false,

                error: "Invalid AI agent"

            });

        }

        // ------------------------------------
        // LOAD AGENT INSTRUCTIONS
        // ------------------------------------

        const systemInstruction =
            getAgentInstructions(selectedAgent);

        // ------------------------------------
        // PREPARE SCREENSHOTS
        // ------------------------------------

        const imageData = prepareImages(images);

        // ------------------------------------
        // PREPARE CHAT HISTORY
        // ------------------------------------

        const chatHistory = prepareHistory(
            history,
            message
        );

        // ------------------------------------
        // CURRENT USER MESSAGE
        // ------------------------------------

        const userParts = [

            {
                text: message
            },

            ...imageData.parts

        ];

        const contents = [

            ...chatHistory,

            {
                role: "user",
                parts: userParts
            }

        ];

        // ------------------------------------
        // CONNECT GEMINI
        // ------------------------------------

        const ai = await getAI();

        // ------------------------------------
        // GENERATE AI RESPONSE
        // ------------------------------------

        const response = await ai.models.generateContent({

            model: GEMINI_MODEL,

            contents: contents,

            config: {

                systemInstruction: systemInstruction,

                temperature: 0.7

            }

        });

        const reply = response.text || "";

        if (!reply) {

            throw new Error(
                "AI returned an empty response"
            );

        }

        // ------------------------------------
        // SEND RESPONSE
        // ------------------------------------

        res.json({

            success: true,

            agentId: selectedAgent,

            agentName: agents[selectedAgent].name,

            reply: reply,

            response: reply,

            text: reply,

            imageCount: imageData.parts.length

        });

    } catch (error) {

        console.error(
            "CHAT ERROR:",
            error
        );

        const status = error.status || 500;

        res.status(
            status >= 400 && status < 600 ? status : 500
        ).json({

            success: false,

            error: error.message || "AI request failed"

        });

    }

});

// ============================================
// 404 HANDLER
// ============================================

app.use((req, res) => {

    res.status(404).json({

        success: false,

        error: "API route not found"

    });

});

// ============================================
// SERVER START
// ============================================

app.listen(PORT, () => {

    console.log("--------------------------------");

    console.log("CHETAN AI STUDIO BACKEND STARTED");

    console.log("--------------------------------");

    console.log("Port:", PORT);

    console.log("Total AI Agents:", Object.keys(agents).length);

    console.log("Gemini Model:", GEMINI_MODEL);

    console.log("Message Limit:", MAX_MESSAGE_LENGTH);

    console.log("Maximum Screenshots:", MAX_IMAGES);

    console.log("Maximum Image Size: 10 MB each");

    console.log("Total Image Limit: 200 MB");

    console.log("--------------------------------");

});
