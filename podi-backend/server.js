// server.js —— Gemini + 对话历史 + 自动读取最新 transcript

import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";

const app = express();

app.use(cors());
app.use(express.json());

// 1️⃣ 初始化 Gemini
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.warn("⚠️ GEMINI_API_KEY is not set in .env, LLM calls will fallback to placeholder.");
}

let geminiModel = null;
if (GEMINI_API_KEY) {
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  // 👉 这里使用 gemini-2.5-flash（也可以改成 gemini-2.5-pro）
  geminiModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
}

// 2️⃣ 自动从本地文件夹读取「最新的 podcast_*.txt」作为 transcript
// 你的 transcript 文件夹（你刚刚说的那个路径）
const PODCAST_DIR = "/Users/vgtbdgxt/Podi/podi-backend/Gemini/transcript";

/**
 * 在 PODCAST_DIR 中查找最新的 podcast_*.txt 文件内容
 * 例如：podcast_5min_2025-11-04_20-12.txt
 */
function getLatestTranscript() {
  if (!PODCAST_DIR) {
    console.warn("⚠️ PODCAST_DIR is not set, no transcript will be used.");
    return "";
  }

  try {
    const entries = fs.readdirSync(PODCAST_DIR, { withFileTypes: true });

    const candidates = entries
      .filter(
        (e) =>
          e.isFile() &&
          e.name.startsWith("podcast_") &&
          e.name.endsWith(".txt")
      )
      .map((e) => {
        const fullPath = path.join(PODCAST_DIR, e.name);
        const stat = fs.statSync(fullPath);
        return { fullPath, mtime: stat.mtime };
      })
      // 按修改时间从新到旧排序
      .sort((a, b) => b.mtime - a.mtime);

    if (candidates.length === 0) {
      console.warn("⚠️ No podcast_*.txt found in:", PODCAST_DIR);
      return "";
    }

    const latest = candidates[0];
    console.log("📄 Using transcript file:", latest.fullPath);
    const text = fs.readFileSync(latest.fullPath, "utf-8");
    return text;
  } catch (err) {
    console.warn("⚠️ Failed to read latest transcript:", err.message);
    return "";
  }
}

// 3️⃣ 在内存中保存每个用户的对话历史
// 结构类似： { Ellen: [ { role: "user", text: "Hi" }, { role: "podi", text: "Hello" } ] }
const sessions = {};

function pushToHistory(username, message) {
  if (!sessions[username]) {
    sessions[username] = [];
  }
  sessions[username].push(message);

  // 只保留最近 10 条记录，避免太长
  if (sessions[username].length > 10) {
    sessions[username] = sessions[username].slice(-10);
  }
}

/**
 * 4️⃣ 调用 LLM：带上历史 & transcript
 */
async function callLLMWithHistory(username, mode, userInput, transcriptText = "") {
  if (!geminiModel) {
    return "My brain (Gemini) is not connected yet, but I’m here 🧠✨";
  }

  const history = sessions[username] || [];
  const snippet = transcriptText ? transcriptText.slice(0, 4000) : "";

  const systemInstruction = `
You are Podi, a friendly AI podcast host.
User name is ${username}.
Current mode is: ${mode}.

You have access to the current podcast transcript (may be partial):
"""${snippet}"""

Rules:
- If mode is "qa": answer the user's question clearly and concisely, 1–3 sentences.
- If mode is "playing": talk like you're interacting during playback: ask for opinions, highlight interesting parts, invite comments. Keep it short.
- Use the transcript as context when relevant, but do NOT paste big chunks from it.
- Warm, natural tone. Short replies.
`;

  const contents = [
    {
      role: "user",
      parts: [{ text: systemInstruction }]
    }
  ];

  // 把历史对话附上（user / podi）
  for (const msg of history) {
    contents.push({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.text }]
    });
  }

  // 再加上当前这一轮用户输入
  contents.push({
    role: "user",
    parts: [{ text: userInput }]
  });

  try {
    const result = await geminiModel.generateContent({ contents });
    const response = result.response;
    const text = response.text();
    return text;
  } catch (e) {
    console.error("Gemini generateContent error:", e);
    return "I tried to think with my Gemini brain, but something went wrong 🧠❌";
  }
}

// 5️⃣ 主接口：/api/chat
app.post("/api/chat", async (req, res) => {
  const {
    username = "Guest",
    mode = "qa",          // "dailyLogin" | "reLogin" | "playing" | "postPlay" | "qa"
    userInput = "",
    transcript = ""       // 前端传的话会优先用；否则用本地最新文件
  } = req.body;

  let replyText = "";

  try {
    if (!sessions[username]) {
      sessions[username] = [];
    }

    if (mode === "dailyLogin") {
      replyText = `Hey ${username}! Today’s podcast is freshly baked 🍞 Tap me or say “Podi start” to begin playing.`;
      pushToHistory(username, { role: "podi", text: replyText });

    } else if (mode === "reLogin") {
      replyText = `Welcome back, ${username}! Want to pick up right where you left off? 🎧`;
      pushToHistory(username, { role: "podi", text: replyText });

    } else if (mode === "postPlay") {
      replyText = `That’s all for today! Want me to find something new for you to listen to? 🎧`;
      pushToHistory(username, { role: "podi", text: replyText });

    } else if (mode === "playing" || mode === "qa") {
      // 这两种模式会调用 LLM + 使用历史 + transcript
      const trimmed = (userInput || "").trim();

      if (trimmed) {
        pushToHistory(username, { role: "user", text: trimmed });
      }

      // ⭐ 优先用前端传来的 transcript，否则读取本地最新的 podcast_*.txt
      const bodyTranscript = (transcript || "").trim();
      const transcriptToUse = bodyTranscript || getLatestTranscript();

      replyText = await callLLMWithHistory(
        username,
        mode,
        trimmed,
        transcriptToUse
      );

      pushToHistory(username, { role: "podi", text: replyText });

    } else {
      // 未知模式兜底
      replyText = "Hi there! I’m not sure what mode I’m in 🤔";
      pushToHistory(username, { role: "podi", text: replyText });
    }

    // 始终返回 200 + 文本，前端就不会看到 “Oops...” 那条
    res.json({ role: "podi", text: replyText });
  } catch (err) {
    console.error("Error in /api/chat:", err);
    res.json({
      role: "podi",
      text: "My brain (server) ran into an error just now 🧠❌. Please check backend logs."
    });
  }
});

// 6️⃣ 启动服务器（5050 端口，前端 fetch 要对齐）
const PORT = 5050;
app.listen(PORT, () => {
  console.log(`✅ Podi Gemini backend running on http://localhost:${PORT}`);
});
