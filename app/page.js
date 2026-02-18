"use client";

import { useState, useRef, useEffect, useCallback } from "react";

const NAVY = "#242B5A";
const TEAL = "#007DAD";
const GREEN = "#ADCE6D";
const LIGHT_BG = "#F4F7FA";
const WHITE = "#FFFFFF";

const WELCOME_MSG = {
  role: "assistant",
  content:
    "G'day \u2014 welcome to the LevelUp HR & People Function Diagnostic.\n\nWe're going to have a quick conversation \u2014 about 10 minutes \u2014 to get a picture of how your HR function is set up, where the pressure points are, and what might need attention. Think of it as a health check across your people operating model, your core HR processes, and the technology that supports them.\n\nThere's no wrong answer here. The more honest you are about what's working and what isn't, the more useful this will be.\n\nLet's kick off: what's your name, your company, and your role? And roughly how many people are you managing across the business \u2014 employees and contractors?",
};

function renderText(text) {
  if (!text) return null;
  const lines = text.split("\n");
  return lines.map((line, i) => {
    if (line.startsWith("### ")) {
      return (
        <div
          key={i}
          style={{
            fontWeight: 700,
            fontSize: 15,
            color: TEAL,
            marginTop: i > 0 ? 16 : 0,
            marginBottom: 4,
            letterSpacing: "0.2px",
          }}
        >
          {line.replace("### ", "")}
        </div>
      );
    }
    const parts = line.split(/(\*\*.*?\*\*)/g);
    const rendered = parts.map((part, j) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={j}>{part.slice(2, -2)}</strong>;
      }
      return <span key={j}>{part}</span>;
    });
    return (
      <div key={i} style={{ minHeight: line.trim() === "" ? 12 : "auto" }}>
        {rendered}
      </div>
    );
  });
}

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 5, padding: "8px 0", alignItems: "center" }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: TEAL,
            opacity: 0.5,
            animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
      <style>{`@keyframes pulse { 0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }`}</style>
    </div>
  );
}

function ProgressBar({ messages }) {
  const userMsgCount = messages.filter((m) => m.role === "user").length;
  const progress = Math.min(userMsgCount / 10, 1);
  const stages = [
    "Getting Started",
    "Operating Model",
    "Core Processes",
    "Systems & Technology",
    "Risk Triage",
    "Ready for Summary",
  ];
  const stageIndex = Math.min(Math.floor(userMsgCount / 2), stages.length - 1);

  return (
    <div style={{ padding: "12px 20px", borderBottom: "1px solid #E8ECF0", background: WHITE }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 6,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: TEAL,
            letterSpacing: "0.5px",
            textTransform: "uppercase",
          }}
        >
          {stages[stageIndex]}
        </span>
        <span style={{ fontSize: 11, color: "#999" }}>
          ~{Math.max(10 - userMsgCount, 1)} min remaining
        </span>
      </div>
      <div style={{ height: 4, borderRadius: 2, background: "#E8ECF0", overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            borderRadius: 2,
            background: `linear-gradient(90deg, ${TEAL}, ${GREEN})`,
            width: `${progress * 100}%`,
            transition: "width 0.6s ease",
          }}
        />
      </div>
    </div>
  );
}

export default function Home() {
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [briefGenerated, setBriefGenerated] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!loading) inputRef.current?.focus();
  }, [loading]);

  const sendMessage = useCallback(async () => {
    if (!input.trim() || loading) return;

    const userMsg = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const apiMessages = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const assistantText = data.text || "I had trouble processing that. Could you try again?";

      if (
        assistantText.includes("### Organisation Profile") ||
        assistantText.includes("### Operating Model Assessment") ||
        assistantText.includes("### Process Health")
      ) {
        setBriefGenerated(true);
      }

      setMessages((prev) => [...prev, { role: "assistant", content: assistantText }]);
    } catch (err) {
      console.error("Send error:", err);
      setError("Something went wrong \u2014 please try again.");
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const copyBrief = () => {
    const briefMsg = [...messages]
      .reverse()
      .find(
        (m) =>
          m.role === "assistant" &&
          (m.content.includes("### Organisation Profile") ||
            m.content.includes("### Operating Model Assessment") ||
            m.content.includes("### Process Health"))
      );
    if (briefMsg) {
      navigator.clipboard.writeText(briefMsg.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const emailBrief = () => {
    const briefMsg = [...messages]
      .reverse()
      .find(
        (m) =>
          m.role === "assistant" &&
          (m.content.includes("### Organisation Profile") ||
            m.content.includes("### Operating Model Assessment") ||
            m.content.includes("### Process Health"))
      );
    if (briefMsg) {
      const subject = encodeURIComponent("HR & People Function Diagnostic \u2014 Summary");
      const body = encodeURIComponent(briefMsg.content);
      window.open(`mailto:justin@lvlup.au?subject=${subject}&body=${body}`);
    }
  };

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: LIGHT_BG,
        fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          background: NAVY,
          padding: "16px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow: "0 2px 12px rgba(36,43,90,0.15)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span style={{ fontWeight: 700, fontSize: 22, color: WHITE }}>Level</span>
            <span style={{ fontWeight: 700, fontSize: 22, color: GREEN }}>Up</span>
          </div>
          <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.2)" }} />
          <span style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", fontWeight: 500 }}>
            HR & People Function Diagnostic
          </span>
        </div>
        <div
          style={{
            background: "rgba(255,255,255,0.1)",
            borderRadius: 20,
            padding: "6px 14px",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: GREEN }} />
          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.8)" }}>Secure conversation</span>
        </div>
      </div>

      {/* PROGRESS */}
      <ProgressBar messages={messages} />

      {/* CHAT AREA */}
      <div style={{ flex: 1, overflow: "auto", padding: "20px 0" }}>
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "0 20px" }}>
          {messages.map((msg, i) => {
            const isUser = msg.role === "user";
            const isBrief =
              msg.role === "assistant" &&
              (msg.content.includes("### Organisation Profile") ||
                msg.content.includes("### Operating Model Assessment") ||
                msg.content.includes("### Process Health"));

            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: isUser ? "flex-end" : "flex-start",
                  marginBottom: 16,
                  animation: "fadeIn 0.3s ease",
                }}
              >
                {!isUser && (
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      background: NAVY,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 10,
                      flexShrink: 0,
                      marginTop: 4,
                    }}
                  >
                    <span style={{ color: GREEN, fontWeight: 700, fontSize: 13 }}>LU</span>
                  </div>
                )}
                <div
                  style={{
                    maxWidth: isBrief ? "90%" : "78%",
                    background: isUser ? TEAL : WHITE,
                    color: isUser ? WHITE : "#333",
                    padding: isBrief ? "20px 24px" : "14px 18px",
                    borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                    fontSize: 15,
                    lineHeight: 1.6,
                    boxShadow: isUser
                      ? "0 2px 8px rgba(0,125,173,0.2)"
                      : "0 1px 4px rgba(0,0,0,0.06)",
                    border: isBrief ? `2px solid ${GREEN}` : "none",
                  }}
                >
                  {renderText(msg.content)}
                  {isBrief && (
                    <div
                      style={{
                        marginTop: 16,
                        paddingTop: 14,
                        borderTop: "1px solid #E8ECF0",
                        display: "flex",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        onClick={copyBrief}
                        style={{
                          background: NAVY,
                          color: WHITE,
                          border: "none",
                          borderRadius: 8,
                          padding: "10px 20px",
                          fontWeight: 600,
                          fontSize: 13,
                          cursor: "pointer",
                          transition: "all 0.2s",
                          fontFamily: "inherit",
                        }}
                        onMouseOver={(e) => (e.target.style.background = TEAL)}
                        onMouseOut={(e) => (e.target.style.background = NAVY)}
                      >
                        {copied ? "\u2713 Copied!" : "Copy Diagnostic Summary"}
                      </button>
                      <button
                        onClick={emailBrief}
                        style={{
                          background: "transparent",
                          color: TEAL,
                          border: `2px solid ${TEAL}`,
                          borderRadius: 8,
                          padding: "10px 20px",
                          fontWeight: 600,
                          fontSize: 13,
                          cursor: "pointer",
                          transition: "all 0.2s",
                          fontFamily: "inherit",
                        }}
                        onMouseOver={(e) => {
                          e.target.style.background = TEAL;
                          e.target.style.color = WHITE;
                        }}
                        onMouseOut={(e) => {
                          e.target.style.background = "transparent";
                          e.target.style.color = TEAL;
                        }}
                      >
                        Email to LevelUp
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 16 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: NAVY,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                  flexShrink: 0,
                }}
              >
                <span style={{ color: GREEN, fontWeight: 700, fontSize: 13 }}>LU</span>
              </div>
              <div
                style={{
                  background: WHITE,
                  padding: "14px 18px",
                  borderRadius: "18px 18px 18px 4px",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                }}
              >
                <TypingDots />
              </div>
            </div>
          )}

          {error && (
            <div style={{ textAlign: "center", padding: 12, color: "#cc4444", fontSize: 13 }}>
              {error}
            </div>
          )}

          <div ref={chatEndRef} />
        </div>
      </div>

      {/* INPUT */}
      <div
        style={{
          borderTop: "1px solid #E8ECF0",
          background: WHITE,
          padding: "16px 20px",
          paddingBottom: "max(16px, env(safe-area-inset-bottom))",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            maxWidth: 720,
            margin: "0 auto",
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              briefGenerated
                ? "Ask a follow-up question or close this tab..."
                : "Type your response..."
            }
            disabled={loading}
            rows={1}
            style={{
              flex: 1,
              resize: "none",
              border: "2px solid #E8ECF0",
              borderRadius: 14,
              padding: "12px 16px",
              fontSize: 15,
              lineHeight: 1.5,
              outline: "none",
              transition: "border-color 0.2s",
              minHeight: 48,
              maxHeight: 120,
              overflow: "auto",
              background: loading ? "#F9FAFB" : WHITE,
              fontFamily: "inherit",
            }}
            onFocus={(e) => (e.target.style.borderColor = TEAL)}
            onBlur={(e) => (e.target.style.borderColor = "#E8ECF0")}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || loading}
            style={{
              background: input.trim() && !loading ? TEAL : "#CCC",
              border: "none",
              borderRadius: 14,
              width: 48,
              height: 48,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: input.trim() && !loading ? "pointer" : "default",
              transition: "all 0.2s",
              flexShrink: 0,
            }}
            onMouseOver={(e) => {
              if (input.trim() && !loading) e.currentTarget.style.background = NAVY;
            }}
            onMouseOut={(e) => {
              if (input.trim() && !loading) e.currentTarget.style.background = TEAL;
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
        <div
          style={{
            maxWidth: 720,
            margin: "8px auto 0",
            textAlign: "center",
            fontSize: 11,
            color: "#BBB",
          }}
        >
          Powered by LevelUp Applied Technology &middot; lvlup.au &middot; Your responses are
          confidential
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        textarea::placeholder { color: #BBB; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: #D0D5DD; border-radius: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
      `}</style>
    </div>
  );
}
