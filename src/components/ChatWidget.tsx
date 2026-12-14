import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const STEP_1_GREETING =
  "Hello! Welcome to Oskayi Consult - National Affordable Housing Program. We build for workers. Are you a salaried worker or government worker earning GHS 2,000 or more? Reply YES or NO.";

export const ChatWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: STEP_1_GREETING,
    },
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const nextHistory: ChatMessage[] = [...messages, { role: "user", text: trimmed }];
    setMessages(nextHistory);
    setInput("");
    setErrorMsg(null);
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextHistory }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Could not reach Oskayi Agent. Please WhatsApp 0244905505.");
      } else {
        setMessages((prev) => [...prev, { role: "assistant", text: data.reply }]);
      }
    } catch {
      setErrorMsg("Network error. Please call or WhatsApp 0244905505 directly.");
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendText(input);
  };

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-[42px] px-2.5 sm:px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-[11px] sm:text-sm font-bold shadow-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer border border-blue-700"
        >
          <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>Chat with Oskayi Agent</span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="Chat with Oskayi Agent"
          className="w-[calc(100vw-2rem)] sm:w-96 bg-white border-2 border-blue-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
        >
          <div className="bg-blue-900 text-white px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold">Oskayi Agent</p>
              <p className="text-xs text-blue-100">Same guide as WhatsApp 0244905505 · Free to apply</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="p-1.5 rounded-lg hover:bg-blue-800 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl text-sm leading-relaxed whitespace-pre-line ${
                  m.role === "user"
                    ? "bg-orange-600 text-white ml-8 font-medium"
                    : "bg-white text-slate-900 border border-slate-200 mr-6"
                }`}
              >
                {m.text}
              </div>
            ))}
            {sending && (
              <p className="text-xs text-slate-500 font-medium px-1">Oskayi Agent is typing...</p>
            )}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 font-medium">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Quick-tap replies for YES / NO / 1 / 2 on phones */}
          <div className="px-3 pt-2 bg-white border-t border-slate-200 flex items-center gap-1.5 flex-wrap">
            {["YES", "NO", "1", "2"].map((quick) => (
              <button
                key={quick}
                type="button"
                disabled={sending}
                onClick={() => sendText(quick)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-900 hover:text-white text-slate-900 text-xs font-extrabold border border-slate-300 cursor-pointer disabled:opacity-50"
              >
                {quick}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="p-3 bg-white flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Reply here..."
              className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
