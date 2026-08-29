"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  showWebsite?: boolean;
  websiteUrl?: string;
  aiFallback?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY = "uos-ai-chat-sessions-v2";
const UOS_WEBSITE = "https://www.uos.edu.pk/";
const UNIVERSITY_BACKGROUND = "/uos.jpg";
const MAX_STORED_SESSIONS = 30;

const suggestedQuestions = [
  {
    icon: "🎓",
    text: "Admission requirements",
    query:
      "What are the admission requirements at University of Sargodha?",
  },
  {
    icon: "⚙️",
    text: "Mechanical Engineering eligibility",
    query:
      "What is the eligibility for BSc Mechanical Engineering at University of Sargodha?",
  },
  {
    icon: "💳",
    text: "BS Accounting & Finance fee",
    query:
      "What is the regular semester fee for BS Accounting and Finance?",
  },
  {
    icon: "📚",
    text: "Available programs",
    query:
      "What programs and degrees are offered at University of Sargodha?",
  },
  {
    icon: "📄",
    text: "Documents required",
    query:
      "What documents are required for admission at University of Sargodha?",
  },
  {
    icon: "📞",
    text: "Contact information",
    query:
      "What is the contact information of University of Sargodha?",
  },
];

function createId(): string {
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function createNewSession(): ChatSession {
  const now = Date.now();

  return {
    id: createId(),
    title: "New conversation",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

function renderInline(
  text: string,
  keyPrefix: string
) {
  const parts = text.split(
    /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g
  );

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;

    if (
      (part.startsWith("**") &&
        part.endsWith("**")) ||
      (part.startsWith("__") &&
        part.endsWith("__"))
    ) {
      return (
        <strong key={key}>
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (
      part.startsWith("*") &&
      part.endsWith("*") &&
      part.length > 2
    ) {
      return (
        <em key={key}>
          {part.slice(1, -1)}
        </em>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

function AnswerContent({
  content,
}: {
  content: string;
}) {
  const lines = content
    .replace(/\r/g, "")
    .split("\n");

  const blocks: ReactNode[] = [];

  let paragraph: string[] = [];
  let bullets: string[] = [];
  let numbered: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;

    const text = paragraph.join(" ").trim();

    if (text) {
      blocks.push(
        <p
          key={`p-${blocks.length}`}
          className="mb-4 last:mb-0"
        >
          {renderInline(
            text,
            `p-${blocks.length}`
          )}
        </p>
      );
    }

    paragraph = [];
  };

  const flushBullets = () => {
    if (!bullets.length) return;

    blocks.push(
      <ul
        key={`ul-${blocks.length}`}
        className="mb-4 list-disc space-y-1.5 pl-5 last:mb-0"
      >
        {bullets.map((item, index) => (
          <li key={`li-${index}`}>
            {renderInline(
              item,
              `li-${blocks.length}-${index}`
            )}
          </li>
        ))}
      </ul>
    );

    bullets = [];
  };

  const flushNumbered = () => {
    if (!numbered.length) return;

    blocks.push(
      <ol
        key={`ol-${blocks.length}`}
        className="mb-4 list-decimal space-y-1.5 pl-5 last:mb-0"
      >
        {numbered.map((item, index) => (
          <li key={`num-${index}`}>
            {renderInline(
              item,
              `num-${blocks.length}-${index}`
            )}
          </li>
        ))}
      </ol>
    );

    numbered = [];
  };

  const flushLists = () => {
    flushBullets();
    flushNumbered();
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushLists();
      return;
    }

    const heading = line.match(
      /^#{1,3}\s+(.+)$/
    );

    if (heading) {
      flushParagraph();
      flushLists();

      blocks.push(
        <h3
          key={`h-${blocks.length}`}
          className="mb-3 mt-5 text-base font-bold text-[#0b4788] first:mt-0"
        >
          {renderInline(
            heading[1],
            `h-${blocks.length}`
          )}
        </h3>
      );

      return;
    }

    const bullet = line.match(
      /^(?:[-•]|\*)\s+(.+)$/
    );

    if (bullet) {
      flushParagraph();
      flushNumbered();
      bullets.push(bullet[1]);
      return;
    }

    const number = line.match(
      /^\d+[.)]\s+(.+)$/
    );

    if (number) {
      flushParagraph();
      flushBullets();
      numbered.push(number[1]);
      return;
    }

    paragraph.push(
      line.replace(/^`|`$/g, "")
    );
  });

  flushParagraph();
  flushLists();

  return (
    <div className="whitespace-normal">
      {blocks}
    </div>
  );
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(
    [],
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

export default function Home() {
  const [sessions, setSessions] = useState<
    ChatSession[]
  >([]);

  const [activeSessionId, setActiveSessionId] =
    useState("");

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] =
    useState(false);
  const [error, setError] = useState("");

  const messagesEndRef =
    useRef<HTMLDivElement>(null);

  const textareaRef =
    useRef<HTMLTextAreaElement>(null);

  const activeSession = useMemo(
    () =>
      sessions.find(
        (session) =>
          session.id === activeSessionId
      ) ?? null,
    [sessions, activeSessionId]
  );

  const messages = useMemo(
    () => activeSession?.messages ?? [],
    [activeSession]
  );

  /* LOAD CHAT HISTORY */
  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      try {
        const saved =
          localStorage.getItem(STORAGE_KEY);

        if (saved) {
          const parsed =
            JSON.parse(saved) as ChatSession[];

          if (
            Array.isArray(parsed) &&
            parsed.length
          ) {
            const valid = parsed.filter(
              (session) =>
                session &&
                typeof session.id ===
                  "string" &&
                Array.isArray(
                  session.messages
                )
            );

            if (valid.length) {
              setSessions(
                valid.slice(
                  0,
                  MAX_STORED_SESSIONS
                )
              );

              setActiveSessionId(
                valid[0].id
              );

              return;
            }
          }
        }

        const first = createNewSession();

        setSessions([first]);
        setActiveSessionId(first.id);
      } catch (loadError) {
        console.warn(
          "Could not load local chat history",
          loadError
        );

        const first = createNewSession();

        setSessions([first]);
        setActiveSessionId(first.id);
      }
    }, 0);

    return () =>
      window.clearTimeout(loadTimer);
  }, []);

  /* SAVE CHAT HISTORY */
  useEffect(() => {
    if (!sessions.length) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(
          sessions.slice(
            0,
            MAX_STORED_SESSIONS
          )
        )
      );
    } catch (saveError) {
      console.warn(
        "Could not save local chat history",
        saveError
      );
    }
  }, [sessions]);

  /* AUTO SCROLL */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  /* TEXTAREA HEIGHT */
  useEffect(() => {
    const textarea =
      textareaRef.current;

    if (!textarea) return;

    textarea.style.height = "auto";

    textarea.style.height = `${Math.min(
      textarea.scrollHeight,
      150
    )}px`;
  }, [input]);

  /* NEW CHAT */
  const startNewChat = () => {
    const next = createNewSession();

    setSessions((current) =>
      [next, ...current].slice(
        0,
        MAX_STORED_SESSIONS
      )
    );

    setActiveSessionId(next.id);
    setInput("");
    setError("");
    setHistoryOpen(false);

    window.setTimeout(
      () =>
        textareaRef.current?.focus(),
      50
    );
  };

  /* SELECT CHAT */
  const selectChat = (
    sessionId: string
  ) => {
    setActiveSessionId(sessionId);
    setError("");
    setHistoryOpen(false);
  };

  /* DELETE CHAT */
  const deleteChat = (
    sessionId: string,
    event: MouseEvent
  ) => {
    event.stopPropagation();

    setSessions((current) => {
      const remaining = current.filter(
        (session) =>
          session.id !== sessionId
      );

      if (!remaining.length) {
        const next = createNewSession();

        setActiveSessionId(next.id);

        return [next];
      }

      if (
        sessionId === activeSessionId
      ) {
        setActiveSessionId(
          remaining[0].id
        );
      }

      return remaining;
    });
  };

  /* CLEAR HISTORY */
  const clearHistory = () => {
    const next = createNewSession();

    setSessions([next]);
    setActiveSessionId(next.id);
    setInput("");
    setError("");

    try {
      localStorage.removeItem(
        STORAGE_KEY
      );
    } catch {
      // Ignore localStorage errors.
    }
  };

  /* ASK QUESTION */
  const askQuestion = async (
    suggested?: string
  ) => {
    const query = (
      suggested ?? input
    ).trim();

    if (!query || loading) return;

    let sessionId = activeSessionId;

    if (!sessionId) {
      const next = createNewSession();

      setSessions([next]);
      setActiveSessionId(next.id);

      sessionId = next.id;
    }

    const userMessage: Message = {
      id: createId(),
      role: "user",
      content: query,
      timestamp: Date.now(),
    };

    setInput("");
    setError("");
    setLoading(true);

    setSessions((current) =>
      current.map((session) => {
        if (session.id !== sessionId) {
          return session;
        }

        const first =
          session.messages.length === 0;

        return {
          ...session,

          title: first
            ? query.length > 55
              ? `${query.slice(0, 55)}...`
              : query
            : session.title,

          messages: [
            ...session.messages,
            userMessage,
          ],

          updatedAt: Date.now(),
        };
      })
    );

    try {
      const response = await fetch(
        "/api/query",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            query,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        if (response.status === 429) {
          const retry = Number(
            data?.retryAfterSeconds
          );

          const waitText =
            Number.isFinite(retry) &&
            retry > 0
              ? ` Please try again in about ${retry} seconds.`
              : " Please try again later.";

          throw new Error(
            `Gemini API quota has been reached.${waitText}`
          );
        }

        throw new Error(
          data?.details ||
            data?.error ||
            "Unable to get a response."
        );
      }

      const answer =
        typeof data?.answer ===
          "string" &&
        data.answer.trim()
          ? data.answer.trim()
          : "I couldn't find enough verified UOS information to answer this accurately.";

      const assistantMessage: Message =
        {
          id: createId(),
          role: "assistant",
          content: answer,
          timestamp: Date.now(),
          showWebsite:
            data?.showWebsite === true,
          websiteUrl:
            data?.websiteUrl ||
            UOS_WEBSITE,
          aiFallback:
            data?.aiFallback === true,
        };

      setSessions((current) =>
        current.map((session) =>
          session.id === sessionId
            ? {
                ...session,

                messages: [
                  ...session.messages,
                  assistantMessage,
                ],

                updatedAt: Date.now(),
              }
            : session
        )
      );
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Unable to get a response right now.";

      console.error(
        "UOS chatbot error:",
        requestError
      );

      setError(message);

      setSessions((current) =>
        current.map((session) =>
          session.id === sessionId
            ? {
                ...session,

                messages: [
                  ...session.messages,
                  {
                    id: createId(),
                    role: "assistant",
                    content:
                      "I couldn't complete the AI response right now. The request may have reached the Gemini API limit or the service may be temporarily unavailable. Please try again later.",
                    timestamp:
                      Date.now(),
                  },
                ],

                updatedAt: Date.now(),
              }
            : session
        )
      );
    } finally {
      setLoading(false);

      window.setTimeout(
        () =>
          textareaRef.current?.focus(),
        80
      );
    }
  };

  /* ENTER TO SEND */
  const handleKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      void askQuestion();
    }
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#edf7ff] text-[#17365d]">

      {/* BACKGROUND */}
      <div
        className="fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url("${UNIVERSITY_BACKGROUND}")`,
        }}
      />

      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-[#edf7ff]/90 via-[#edf7ff]/85 to-[#edf7ff]/96" />

      {/* SIDEBAR OVERLAY */}
      {historyOpen && (
        <button
          type="button"
          aria-label="Close chat history"
          onClick={() =>
            setHistoryOpen(false)
          }
          className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px]"
        />
      )}

      {/* CHAT HISTORY SIDEBAR */}
      <aside
        className={`fixed left-0 top-0 z-50 h-screen w-[320px] max-w-[88vw] overflow-hidden border-r border-white/70 shadow-[12px_0_45px_rgba(20,60,100,0.20)] transition-transform duration-300 ease-out ${
          historyOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url("${UNIVERSITY_BACKGROUND}")`,
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-b from-white/94 via-[#eef7ff]/95 to-white/97" />

        <div className="relative flex h-full flex-col">

          {/* SIDEBAR HEADER */}
          <div className="border-b border-white/80 bg-white/75 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">

              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0c3f82] shadow-md">
                  <Image
                    src="/unilogo.png"
                    alt="University of Sargodha"
                    width={40}
                    height={40}
                    className="h-10 w-10 object-contain"
                  />
                </div>

                <div>
                  <h2 className="font-bold text-[#0b3d80]">
                    UOS AI Assistant
                  </h2>

                  <p className="text-xs text-slate-500">
                    Chat History
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setHistoryOpen(false)
                }
                aria-label="Close chat history"
                className="flex h-9 w-9 items-center justify-center rounded-full text-2xl text-slate-400 hover:bg-white hover:text-[#0b4c91]"
              >
                ×
              </button>
            </div>

            <button
              type="button"
              onClick={startNewChat}
              className="mt-5 w-full rounded-xl bg-[#0d5bb5] px-4 py-3 font-semibold text-white shadow-md hover:bg-[#084d9d]"
            >
              + New Chat
            </button>
          </div>

          {/* CHAT LIST */}
          <div className="flex-1 overflow-y-auto p-3">
            {[...sessions]
              .sort(
                (a, b) =>
                  b.updatedAt -
                  a.updatedAt
              )
              .map((session) => (
                <div
                  key={session.id}
                  className={`group mb-2 flex items-center rounded-xl border ${
                    session.id ===
                    activeSessionId
                      ? "border-[#91bce9] bg-white/85 shadow-sm"
                      : "border-transparent hover:bg-white/65"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      selectChat(
                        session.id
                      )
                    }
                    className="min-w-0 flex-1 p-3 text-left"
                  >
                    <div className="flex items-start gap-3">

                      <span className="mt-0.5 text-lg">
                        💬
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#244a70]">
                          {session.title}
                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">
                          {
                            session
                              .messages
                              .length
                          }{" "}
                          {session.messages
                            .length === 1
                            ? "message"
                            : "messages"}
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-label="Delete conversation"
                    onClick={(event) =>
                      deleteChat(
                        session.id,
                        event
                      )
                    }
                    className="mr-2 rounded-lg px-2 py-1 text-lg text-slate-400 opacity-0 hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              ))}
          </div>

          {/* SIDEBAR FOOTER */}
          <div className="border-t border-white/80 bg-white/75 p-4 backdrop-blur-xl">

            <button
              type="button"
              onClick={clearHistory}
              className="w-full rounded-xl py-2 text-sm text-slate-500 hover:bg-red-50 hover:text-red-500"
            >
              🗑 Clear chat history
            </button>

            <a
              href={UOS_WEBSITE}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex w-full items-center justify-center rounded-xl border border-[#c9dced] bg-white/75 py-2.5 text-sm font-medium text-[#0b4c91] hover:bg-white"
            >
              🌐 UOS Official Website
            </a>

            <p className="mt-2 text-center text-[10px] text-slate-400">
              Chats are stored locally in your browser.
            </p>
          </div>
        </div>
      </aside>

      <div className="relative min-h-screen">

        {/* NAVBAR */}
        <header className="sticky top-0 z-30 border-b border-white/70 bg-white/75 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">

            {/* CHAT HISTORY */}
            <button
              type="button"
              onClick={() =>
                setHistoryOpen(
                  (open) => !open
                )
              }
              aria-expanded={historyOpen}
              aria-label={
                historyOpen
                  ? "Close chat history"
                  : "Open chat history"
              }
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-sm ${
                historyOpen
                  ? "border-[#78a9dc] bg-[#eaf4ff] text-[#0b4c91]"
                  : "border-[#c8dcec] bg-white/90 text-[#0b4c91] hover:bg-white"
              }`}
            >
              <span className="text-lg">
                ☰
              </span>

              <span className="hidden sm:inline">
                Chat History
              </span>
            </button>

            {/* UOS WEBSITE */}
            <a
              href={UOS_WEBSITE}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#0d5bb5] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#084d9d]"
            >
              <span className="hidden sm:inline">
                UOS Website
              </span>

              <span className="sm:hidden">
                🌐
              </span>
            </a>

          </div>
        </header>

        {/* HERO */}
        <section className="mx-auto max-w-7xl px-4 pb-7 pt-9 sm:px-6">
          <div className="text-center">

            <div className="mb-4 flex items-center justify-center gap-4">

              <div className="hidden h-px w-16 bg-[#76a9df] sm:block" />

              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 shadow-md">
                <Image
                  src="/unilogo.png"
                  alt="University of Sargodha"
                  width={52}
                  height={52}
                  className="h-12 w-12 object-contain"
                />
              </div>

              <div className="hidden h-px w-16 bg-[#76a9df] sm:block" />

            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[#073b80] sm:text-3xl">
              University of Sargodha AI Assistant
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-base leading-6 text-[#234a72] sm:text-lg">
              Your intelligent guide to admissions,
              programs, eligibility, fees and
              university information.
            </p>

          </div>
        </section>

        {/* CHAT SECTION */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-[30px] border border-white/90 bg-white/90 shadow-[0_20px_60px_rgba(38,91,140,0.16)] backdrop-blur-xl">

            {/* CHAT HEADER */}
            <div className="flex items-center justify-between border-b border-[#e5edf5] px-5 py-4 sm:px-6">

              <div>
                <h2 className="font-bold text-[#164d87]">
                  Ask UOS AI
                </h2>

                <p className="text-xs text-slate-500">
                  UOS Prospectus 2026 + Official Website
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-green-600">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                Online
              </div>

            </div>

            {/* CHAT MESSAGES */}
            <div
              className="relative h-[560px] overflow-y-auto bg-cover bg-center"
              style={{
                backgroundImage: `linear-gradient(rgba(247,251,255,0.80), rgba(247,251,255,0.91)), url("${UNIVERSITY_BACKGROUND}")`,
              }}
            >
              <div className="relative z-10 min-h-full px-4 py-7 sm:px-8">

                {messages.length === 0 ? (
                  <div className="flex h-[490px] flex-col items-center justify-center text-center">

                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/90 shadow-lg">
                      <Image
                        src="/unilogo.png"
                        alt="University of Sargodha"
                        width={62}
                        height={62}
                        className="h-14 w-14 object-contain"
                      />
                    </div>

                    <h3 className="mt-5 text-xl font-bold text-[#174c83]">
                      How can I help you?
                    </h3>

                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                      Ask about admissions,
                      programs, eligibility,
                      fees, documents,
                      procedures or university
                      services.
                    </p>

                  </div>
                ) : (
                  <div className="space-y-6">

                    {messages.map(
                      (message) => (
                        <div
                          key={message.id}
                          className={`flex ${
                            message.role ===
                            "user"
                              ? "justify-end"
                              : "justify-start"
                          }`}
                        >
                          <div className="flex max-w-[94%] flex-col sm:max-w-[82%]">

                            <div
                              className={`rounded-2xl px-5 py-4 text-[15px] leading-7 shadow-sm ${
                                message.role ===
                                "user"
                                  ? "rounded-br-md bg-[#0d5db8] text-white shadow-md"
                                  : "rounded-bl-md border border-[#dce8f3] bg-white/95 text-[#344b66]"
                              }`}
                            >
                              {message.role ===
                              "assistant" ? (
                                <AnswerContent
                                  content={
                                    message.content
                                  }
                                />
                              ) : (
                                <p className="whitespace-pre-wrap">
                                  {
                                    message.content
                                  }
                                </p>
                              )}
                            </div>

                            {message.role ===
                              "assistant" &&
                              message.aiFallback && (
                                <p className="mt-1 px-1 text-[10px] text-amber-700">
                                  AI summary unavailable;
                                  relevant verified
                                  UOS information was
                                  returned.
                                </p>
                              )}

                            {message.role ===
                              "assistant" &&
                              message.showWebsite && (
                                <a
                                  href={
                                    message.websiteUrl ||
                                    UOS_WEBSITE
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-3 inline-flex w-fit items-center gap-2 rounded-xl bg-[#0d5db8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#084d9d]"
                                >
                                  🌐 Open Official
                                  UOS Page
                                </a>
                              )}

                            <span className="mt-1.5 px-1 text-[10px] text-slate-400">
                              {formatTime(
                                message.timestamp
                              )}
                            </span>

                          </div>
                        </div>
                      )
                    )}

                    {loading && (
                      <div className="flex justify-start">
                        <div className="rounded-2xl rounded-bl-md border border-[#dce8f3] bg-white/95 px-5 py-4 shadow-sm">

                          <div className="flex items-center gap-2 text-sm text-slate-500">
                            <span className="text-[#0d5db8]">
                              ●
                            </span>

                            <span>
                              Checking the information...
                            </span>
                          </div>

                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />

                  </div>
                )}

              </div>
            </div>

            {/* INPUT */}
            <div className="bg-white/95 p-5">

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void askQuestion();
                }}
                className="flex min-h-[82px] items-center rounded-[45px] border border-[#8db6ef] bg-white px-5 py-2 shadow-[0_8px_30px_rgba(30,80,150,0.10)]"
              >

                <div className="mr-4 hidden text-2xl text-slate-500 sm:block">
                  💬
                </div>

                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(event) =>
                    setInput(
                      event.target.value
                    )
                  }
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  rows={1}
                  maxLength={800}
                  placeholder="Ask anything about University of Sargodha..."
                  className="min-h-[48px] max-h-[150px] flex-1 resize-none border-0 bg-transparent py-3 text-base text-slate-700 outline-none placeholder:text-slate-400"
                />

                <button
                  type="submit"
                  disabled={
                    loading ||
                    !input.trim()
                  }
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#154d9d] to-[#2869bd] text-2xl text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Send question"
                >
                  ➤
                </button>

              </form>

              <p className="mt-2 text-center text-sm text-slate-400">
                Press Enter to send • Shift +
                Enter for a new line
              </p>

              {error && (
                <p className="mt-3 text-center text-sm font-medium text-red-600">
                  {error}
                </p>
              )}

            </div>
          </div>
        </section>

        {/* SUGGESTED QUESTIONS */}
        <div className="mx-auto mt-8 flex w-full max-w-[1100px] flex-wrap justify-center gap-4 px-4 pb-10">

          {suggestedQuestions.map(
            (item) => (
              <button
                key={item.text}
                type="button"
                disabled={loading}
                onClick={() =>
                  void askQuestion(
                    item.query
                  )
                }
                className="group flex items-center gap-3 rounded-full border border-white/90 bg-white/95 px-5 py-3 text-sm font-medium text-[#123d79] shadow-[0_7px_25px_rgba(34,76,128,0.13)] hover:bg-white disabled:opacity-60"
              >

                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#edf4ff]">
                  {item.icon}
                </span>

                <span>
                  {item.text}
                </span>

              </button>
            )
          )}

        </div>

        {/* FOOTER */}
        <footer className="mt-2 border-t border-blue-100 bg-white/95 px-5 py-7">

          <div className="mx-auto grid max-w-[1100px] grid-cols-1 items-center gap-7 text-center md:grid-cols-3 md:text-left">

            {/* LEFT — CONTACTS */}
            <div className="md:border-r md:border-blue-100 md:pr-8">

              <h3 className="text-base font-bold text-[#12376f]">
                Contacts
              </h3>

              <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">

                <p>
                  <span className="font-semibold text-[#12376f]">
                    Address:
                  </span>{" "}
                  University Road,
                  Sargodha, Punjab,
                  Pakistan, 40100
                </p>

                <p>
                  <span className="font-semibold text-[#12376f]">
                    Phone:
                  </span>{" "}
                  048 111 867 111
                </p>

                <p>
                  <span className="font-semibold text-[#12376f]">
                    General inquiries:
                  </span>{" "}
                  <a
                    href="mailto:info@uos.edu.pk"
                    className="text-[#0d5db8] hover:underline"
                  >
                    info@uos.edu.pk
                  </a>
                </p>

                <p>
                  <span className="font-semibold text-[#12376f]">
                    Admission inquiries:
                  </span>{" "}
                  <a
                    href="mailto:admissions@uos.edu.pk"
                    className="text-[#0d5db8] hover:underline"
                  >
                    admissions@uos.edu.pk
                  </a>
                </p>

              </div>
            </div>

            {/* CENTER — BRANDING */}
            <div className="flex flex-col items-center justify-center md:px-6">

              <Image
                src="/unilogo.png"
                alt="University of Sargodha"
                width={52}
                height={52}
                className="h-12 w-12 object-contain"
              />

              <p className="mt-2 text-base font-bold text-[#12376f]">
                University of Sargodha • AI Assistant
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Developed by{" "}
                <span className="font-semibold text-[#12376f]">
                  Rafia Naz
                </span>
              </p>

            </div>

            {/* RIGHT — OFFICIAL WEBSITE */}
            <div className="flex flex-col items-center md:items-start md:border-l md:border-blue-100 md:pl-8">

              <p className="text-base font-bold text-[#12376f]">
                Official Website
              </p>

              <a
                href={UOS_WEBSITE}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 text-sm font-bold text-[#0d5db8] hover:underline"
              >
                www.uos.edu.pk ↗
              </a>

            </div>

          </div>
        </footer>

      </div>
    </main>
  );
}