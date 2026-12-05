// ==========================================
// CHETAN AI STUDIO - COMPLETE SERVER
// 15 AI AGENTS + LARGE CODE + IMAGE SUPPORT
// ==========================================

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;

// ==========================================
// LIMITS
// ==========================================

const MAX_MESSAGE_LENGTH = 200000;
const MAX_IMAGES = 20;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_IMAGE_SIZE = 200 * 1024 * 1024;

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true
}));

app.use(express.json({
    limit: "300mb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "300mb"
}));

app.use(express.static(__dirname));

// ==========================================
// GEMINI CONFIGURATION
// ==========================================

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

// ==========================================
// ALL 15 AI AGENTS
// ==========================================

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

// ==========================================
// AGENT NAME MATCHING
// ==========================================

function normalizeAgentId(value) {

    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[_\s]+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");

}

const agentAliases = {

    "main-ai-manager": "main-ai-manager",
    "main-ai-manager-ai": "main-ai-manager",
    "main-manager": "main-ai-manager",

    "app-creator": "app-creator",
    "app-creator-ai": "app-creator",

    "app-engineer": "app-engineer",
    "app-engineer-ai": "app-engineer",

    "game-creator": "game-creator",
    "game-creator-ai": "game-creator",

    "game-engineer": "game-engineer",
    "game-engineer-ai": "game-engineer",

    "web-designer": "web-designer",
    "web-designer-ai": "web-designer",

    "web-developer": "web-developer",
    "web-developer-ai": "web-developer",

    "bug-detector": "bug-detector",
    "bug-detector-ai": "bug-detector",

    "bug-solver": "bug-solver",
    "bug-solver-ai": "bug-solver",

    "ui-designer": "ui-designer",
    "ui-designer-ai": "ui-designer",

    "ux-expert": "ux-expert",
    "ux-expert-ai": "ux-expert",

    "ai-architect": "ai-architect",
    "ai-architect-ai": "ai-architect",

    "ai-programmer": "ai-programmer",
    "ai-programmer-ai": "ai-programmer",

    "android-builder": "android-builder",
    "android-builder-ai": "android-builder",

    "apk-tester": "apk-tester",
    "apk-tester-ai": "apk-tester"

};

function resolveAgent(value) {

    const normalized = normalizeAgentId(value);

    const resolved =
        agentAliases[normalized] || normalized;

    if (agents[resolved]) {
        return {
            id: resolved,
            fallbackUsed: false
        };
    }

    // Unknown agent par Main AI Manager
    return {
        id: "main-ai-manager",
        fallbackUsed: true
    };

}

// ==========================================
// LOAD AGENT INSTRUCTIONS
// ==========================================

function getAgentInstructions(agentId) {

    const agent = agents[agentId];

    if (!agent) {
        throw new Error("Agent configuration not found");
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

// ==========================================
// HEALTH CHECK
// ==========================================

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

// ==========================================
// AGENT LIST
// ==========================================

app.get("/api/agents", (req, res) => {

    const agentList = Object.entries(agents).map(
        ([id, agent]) => ({
            id: id,
            name: agent.name
        })
    );

    res.json({

        success: true,

        totalAgents: agentList.length,

        agents: agentList

    });

});

// ==========================================
// CHAT HISTORY
// ==========================================

function prepareHistory(history, message) {

    if (!Array.isArray(history)) {
        return [];
    }

    const maxHistory =
        message.length > 50000 ? 2 : 10;

    return history
        .filter(item =>
            item &&
            ["user", "model"].includes(item.role) &&
            typeof item.content === "string"
        )
        .slice(-maxHistory)
        .map(item => ({

            role: item.role,

            parts: [{
                text: item.content.slice(-5000)
            }]

        }));

}

// ==========================================
// IMAGE PROCESSING
// ==========================================

function prepareImages(images) {

    if (!images) {
        return [];
    }

    if (!Array.isArray(images)) {
        throw new Error("Invalid image format");
    }

    if (images.length > MAX_IMAGES) {
        throw new Error(
            "Maximum 20 screenshots allowed"
        );
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    let totalSize = 0;

    const imageParts = [];

    for (const image of images) {

        if (
            !image ||
            typeof image.data !== "string" ||
            !image.mimeType
        ) {
            throw new Error("Invalid screenshot data");
        }

        if (!allowedTypes.includes(image.mimeType)) {
            throw new Error(
                "Only PNG, JPEG and WEBP images are supported"
            );
        }

        const base64 = image.data.replace(
            /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
            ""
        );

        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
            throw new Error("Invalid Base64 image");
        }

        const size = Math.floor(
            (base64.length * 3) / 4
        );

        if (size > MAX_IMAGE_SIZE) {
            throw new Error(
                "One screenshot cannot exceed 10 MB"
            );
        }

        totalSize += size;

        if (totalSize > MAX_TOTAL_IMAGE_SIZE) {
            throw new Error(
                "Total screenshot size cannot exceed 200 MB"
            );
        }

        imageParts.push({

            inlineData: {
                mimeType: image.mimeType,
                data: base64
            }

        });

    }

    return imageParts;

}

// ==========================================
// MAIN CHAT API
// ==========================================

app.post("/api/chat", async (req, res) => {

    try {

        const {
            agentId,
            message,
            history,
            images
        } = req.body || {};

        // Validate message

        if (
            typeof message !== "string" ||
            !message.trim()
        ) {

            return res.status(400).json({

                success: false,

                error: "Please enter a message"

            });

        }

        if (message.length > MAX_MESSAGE_LENGTH) {

            return res.status(413).json({

                success: false,

                error: "Maximum message length is 200000 characters"

            });

        }

        // Resolve agent ID

        const agentResult = resolveAgent(agentId);

        const selectedAgent = agentResult.id;

        // Load agent instructions

        const systemInstruction =
            getAgentInstructions(selectedAgent);

        // Prepare images

        const imageParts = prepareImages(images);

        // Prepare history

        const chatHistory = prepareHistory(
            history,
            message
        );

        // Prepare current message

        const userParts = [
            {
                text: message
            },
            ...imageParts
        ];

        const contents = [

            ...chatHistory,

            {
                role: "user",
                parts: userParts
            }

        ];

        // Connect AI

        const ai = await getAI();

        // Generate response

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
            throw new Error("AI returned an empty response");
        }

        // Send result

        res.json({

            success: true,

            agentId: selectedAgent,

            agentName: agents[selectedAgent].name,

            fallbackUsed: agentResult.fallbackUsed,

            reply: reply,

            response: reply,

            text: reply,

            imageCount: imageParts.length

        });

    } catch (error) {

        console.error("CHAT ERROR:", error);

        res.status(500).json({

            success: false,

            error: error.message || "AI request failed"

        });

    }

});

// ==========================================
// JSON PARSE ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {

    if (error instanceof SyntaxError && error.status === 400) {

        return res.status(400).json({

            success: false,

            error: "Invalid JSON request"

        });

    }

    if (error.type === "entity.too.large") {

        return res.status(413).json({

            success: false,

            error: "Request is too large"

        });

    }

    next(error);

});

// ==========================================
// 404
// ==========================================

app.use((req, res) => {

    res.status(404).json({

        success: false,

        error: "Route not found"

    });

});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {

    console.log("================================");

    console.log("CHETAN AI STUDIO STARTED");

    console.log("================================");

    console.log("Port:", PORT);

    console.log("Total AI Agents:", Object.keys(agents).length);

    console.log("Gemini Model:", GEMINI_MODEL);

    console.log("Message Limit:", MAX_MESSAGE_LENGTH);

    console.log("Maximum Screenshots:", MAX_IMAGES);

    console.log("Maximum Screenshot Size: 10 MB");

    console.log("Total Screenshot Limit: 200 MB");

    console.log("================================");

});
