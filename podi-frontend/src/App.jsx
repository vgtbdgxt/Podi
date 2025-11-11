// src/App.jsx
import { useState } from "react";
import "./App.css";

function App() {
  // 👉 Podi 现在的状态：idle / chatting / playing / paused / thinking
  const [podiMode, setPodiMode] = useState("idle");

  // 👉 聊天记录：只存到前端（每次最多显示2条）
  const [messages, setMessages] = useState([
    { role: "podi", text: "Hi, I’m Podi. Ready for some news?" },
    { role: "user", text: "Yes, give me today’s AI & tech updates!" }
  ]);

  // 👉 输入框里的文字
  const [inputText, setInputText] = useState("");

  // 👉 暂时写死用户名，后面你可以从登录信息里传
  const username = "Ellen";

  /**
   * 通用：往聊天里加一条消息
   * ⚠️ 核心逻辑：永远只保留最后 2 条
   */
  function addMessage(newMessage) {
    setMessages((prevMessages) => {
      const next = [...prevMessages, newMessage];
      return next.slice(-2); // 只拿最后两条
    });
  }

  /**
   * 发送按钮 / 回车时调用：
   * 1. 把用户输入加到 messages 里（右边气泡）
   * 2. 清空输入框
   * 3. 把 Podi 状态变成 thinking
   * 4. 调用后端 /api/chat，让后端去连 Gemini
   * 5. 收到后端返回后，加一条 Podi 的消息（左边气泡）
   */
  async function handleSend() {
    const trimmed = inputText.trim();
    if (!trimmed) return; // 空的不发

    // 1. 先让用户的话显示出来
    addMessage({
      role: "user",
      text: trimmed
    });

    // 2. 清空输入框
    setInputText("");

    // 3. 改成“思考中”的视觉状态
    setPodiMode("thinking");

    try {
      // 4. 调用后端（注意这里的 URL 要和你 server.js 监听的一样）
      const response = await fetch("http://localhost:5050/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username,
          mode: "qa", // 现在先用“问答模式”，之后可以改成 dailyLogin / playing / postPlay 等
          userInput: trimmed
        })
      });

      if (!response.ok) {
        // HTTP 出错的情况（比如 500）
        addMessage({
          role: "podi",
          text: "Oops, something went wrong on my side. Try again in a moment 💔"
        });
        setPodiMode("idle");
        return;
      }

      const data = await response.json();

      // 预期后端返回：{ role: "podi", text: "..." }
      addMessage({
        role: data.role || "podi",
        text: data.text || "Hmm… I don't know what to say right now 🤔"
      });

      // 收到回复后，可以把状态切回 chatting
      setPodiMode("chatting");
    } catch (error) {
      console.error("Error calling backend:", error);
      addMessage({
        role: "podi",
        text: "I couldn’t reach my brain server just now 🧠❌"
      });
      setPodiMode("idle");
    }
  }

  return (
    <div className="app">
      <div className="home">
        {/* 右上角：用户 Profile 入口（以后接路由） */}
        <button
          className="profile-button"
          onClick={() => alert("Go to Profile page（以后在这里换成路由跳转）")}
        >
          <div className="profile-avatar">U</div>
        </button>

        {/* 上方：聊天气泡区域（根据 messages 渲染，永远最多两条） */}
        <div className="chat-bubbles">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={
                "bubble " + (msg.role === "podi" ? "bubble-left" : "bubble-right")
              }
            >
              {msg.text}
            </div>
          ))}
        </div>

        {/* 中间：Podi 圆圆 Icon，根据 podiMode 切换不同状态样式 */}
        <div className={`podi-icon podi-${podiMode}`}>
          P
        </div>

        {/* 下方中间一点：开发用状态切换按钮（你喜欢可以先留着，之后可以删） */}
        <div className="mode-buttons">
          <button onClick={() => setPodiMode("idle")}>Idle</button>
          <button onClick={() => setPodiMode("chatting")}>Chat</button>
          <button onClick={() => setPodiMode("playing")}>Play</button>
          <button onClick={() => setPodiMode("paused")}>Pause</button>
          <button onClick={() => setPodiMode("thinking")}>Think</button>
        </div>

        {/* 播客 Now Playing 卡片（未来可以接你真实的播客信息） */}
        <div className="now-playing">
          <div className="now-playing-title">Now playing</div>
          <div className="now-playing-main">
            <div className="now-playing-info">
              <div className="episode-title">
                AI & Tech Daily - 2025/11/04
              </div>
              <div className="episode-subtitle">
                12 min · Multi-host podcast
              </div>
            </div>
            <button
              className="play-button"
              onClick={() =>
                alert("Play / Pause podcast（以后这里接真实播放器逻辑）")
              }
            >
              ▶︎
            </button>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: "40%" }}></div>
          </div>
        </div>

        {/* 底部输入区：打字给 Podi */}
        <div className="input-area">
          <input
            className="input-field"
            type="text"
            placeholder="Type a message to Podi..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSend();
              }
            }}
          />
          <button className="send-button" onClick={handleSend}>
            ➤
          </button>
        </div>

        {/* 左下角：Transcript 入口 */}
        <button
          className="corner-button corner-left"
          onClick={() =>
            alert("Go to Transcript page（以后换成真正的 Transcript 页面）")
          }
        >
          📝
        </button>

        {/* 右下角：Settings 入口 */}
        <button
          className="corner-button corner-right"
          onClick={() =>
            alert("Go to Settings page（以后换成真正的 Settings 页面）")
          }
        >
          ⚙️
        </button>
      </div>
    </div>
  );
}

export default App;
