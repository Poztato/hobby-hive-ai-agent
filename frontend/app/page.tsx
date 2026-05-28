"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { HobbyHiveClient } from "@/lib/api";
import type { ChatMessage, Phase, ProgressStep, WSMessage } from "@/lib/types";
import { richenMessage } from "@/lib/parse";
import { formatRm, newId } from "@/lib/utils";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ReportViewer } from "@/components/report/ReportViewer";
import { cn } from "@/lib/utils";

const initialSteps: ProgressStep[] = [
  { id: "requirements", label: "Requirements", status: "pending" },
  { id: "starter", label: "Starter kit", status: "pending" },
  { id: "products", label: "Product and place research", status: "pending" },
  { id: "budget", label: "Budget checks", status: "pending" },
  { id: "report", label: "Report", status: "pending" },
];

type CompatibilityState = "pending" | "ok" | "review";

export default function HomePage() {
  const clientRef = useRef<HobbyHiveClient | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: newId("msg"),
      role: "assistant",
      content: "Hey, I am your hobby guide. What is something you have always wanted to try?",
      timestamp: new Date(),
    },
  ]);
  const [phase, setPhase] = useState<Phase>("discover");
  const [input, setInput] = useState("");
  const [budget, setBudget] = useState<number | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [steps, setSteps] = useState<ProgressStep[]>(initialSteps);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [compatibility, setCompatibility] = useState<CompatibilityState>("pending");
  const [compatibilityNote, setCompatibilityNote] = useState("Waiting for kit compatibility checks.");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportHtml, setReportHtml] = useState<string | undefined>();
  const [reportText, setReportText] = useState("");

  const latestAssistantText = useMemo(
    () => [...messages].reverse().find((message) => message.role === "assistant")?.content ?? "",
    [messages]
  );
  const reportAvailable = Boolean(reportHtml || reportText);

  useEffect(() => {
    const client = new HobbyHiveClient();
    clientRef.current = client;
    const unsubscribe = client.onMessage(handleBackendMessage);
    client.connect();
    return () => {
      unsubscribe();
      client.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleBackendMessage(data: WSMessage) {
    if (data.type === "thinking") {
      setIsThinking(true);
      if (data.phase) setPhase(data.phase);
      return;
    }

    if (data.type === "tool_call") {
      setIsThinking(true);
      setActiveTool(data.tool ?? null);
      updateProgress(data.tool ?? "");
      return;
    }

    if (data.type === "error") {
      setIsThinking(false);
      setActiveTool(null);
      setIsOffline(true);
      appendAssistant(data.content || "The backend returned an error. Check the server logs and try again.");
      return;
    }

    if (data.type === "message") {
      setIsThinking(false);
      setActiveTool(null);
      setIsOffline(false);
      if (data.phase) setPhase(data.phase);

      const base: ChatMessage = {
        id: newId("msg"),
        role: "assistant",
        content: data.content || "",
        timestamp: new Date(),
        phase: data.phase,
      };
      const rich = richenMessage(base, budget ?? 0);
      setMessages((current) => [...current, rich]);
      updateCompatibilityFromText(data.content || "");

      if (rich.report_html) {
        setReportHtml(rich.report_html);
        setReportText(data.content || "");
      } else if (data.phase === "deliver") {
        setReportText(data.content || "");
      }
    }
  }

  function appendUser(content: string) {
    setMessages((current) => [...current, { id: newId("msg"), role: "user", content, timestamp: new Date() }]);
  }

  function appendAssistant(content: string) {
    setMessages((current) => [...current, { id: newId("msg"), role: "assistant", content, timestamp: new Date() }]);
  }

  function send(content: string) {
    appendUser(content);
    const parsedBudget = extractBudgetFromUserText(content);
    if (parsedBudget !== null) setBudget(parsedBudget);
    clientRef.current?.send(content);
  }

  function submitChat(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    send(text);
  }

  function updateProgress(tool: string) {
    setSteps((current) =>
      current.map((step) => {
        if (step.id === "requirements") return { ...step, status: "done" };
        if (tool === "generate_starter_kit" && step.id === "starter") return { ...step, status: "in_progress", detail: "Designing the item list" };
        if (tool === "search_products" && step.id === "products") return { ...step, status: "in_progress", detail: "Checking marketplaces" };
        if (tool === "search_places" && step.id === "products") return { ...step, status: "in_progress", detail: "Checking nearby options" };
        if (tool === "optimize_budget" && step.id === "budget") return { ...step, status: "in_progress", detail: "Reranking against budget" };
        if (tool === "generate_report" && step.id === "report") return { ...step, status: "in_progress", detail: "Preparing the proposal" };
        if ((tool === "search_products" || tool === "search_places") && step.id === "starter") return { ...step, status: "done" };
        if (tool === "optimize_budget" && step.id === "products") return { ...step, status: "done" };
        if (tool === "generate_report" && step.id === "budget") return { ...step, status: "done" };
        return step;
      })
    );
  }

  function updateCompatibilityFromText(content: string) {
    if (!/compatib|mismatch|doesn't fit|does not fit|warning|issue/i.test(content)) return;
    if (/incompatible|not compatible|mismatch|doesn't fit|does not fit|warning|issue/i.test(content)) {
      setCompatibility("review");
      setCompatibilityNote("The agent flagged a possible compatibility issue in the latest response.");
      return;
    }
    setCompatibility("ok");
    setCompatibilityNote("The latest checks did not flag compatibility problems.");
  }

  function startOver() {
    clientRef.current?.deleteSession().catch(() => undefined);
    window.location.reload();
  }

  return (
    <main className="hobby-pattern min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold tracking-tight text-stone-900">Hobby Hive</h1>
              <p className="text-xs text-stone-500">AI starter kit builder</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isOffline && (
              <span className="hidden items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 sm:inline-flex">
                <WifiOff className="h-3.5 w-3.5" />
                REST fallback
              </span>
            )}
            <button type="button" onClick={startOver} className="inline-flex h-10 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-700 shadow-sm hover:bg-stone-50">
              <Plus className="h-4 w-4" />
              New chat
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="flex h-[calc(100vh-128px)] min-h-[520px] flex-col overflow-hidden rounded-xl border border-stone-200 bg-stone-50 shadow-sm lg:sticky lg:top-24">
          <ChatWindow messages={messages} isThinking={isThinking} />
          <form onSubmit={submitChat} className="border-t border-stone-200 bg-white p-3">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Type your hobby, budget, location, changes, or approval..."
                className="h-12 min-w-0 flex-1 rounded-full border border-stone-200 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button type="submit" className="inline-flex h-12 items-center gap-2 rounded-full bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700">
                <Send className="h-4 w-4" />
                Send
              </button>
            </div>
          </form>
        </section>

        <StatusPanel
          phase={phase}
          isThinking={isThinking}
          activeTool={activeTool}
          budget={budget}
          steps={steps}
          compatibility={compatibility}
          compatibilityNote={compatibilityNote}
          reportAvailable={reportAvailable}
          onOpenReport={() => {
            if (reportAvailable) setReportOpen(true);
          }}
        />
      </div>

      <ReportViewer
        html={reportHtml}
        fallbackText={reportText || latestAssistantText}
        open={reportOpen}
        onOpenChange={setReportOpen}
        onStartOver={startOver}
      />
    </main>
  );
}

function StatusPanel({
  phase,
  isThinking,
  activeTool,
  budget,
  steps,
  compatibility,
  compatibilityNote,
  reportAvailable,
  onOpenReport,
}: {
  phase: Phase;
  isThinking: boolean;
  activeTool: string | null;
  budget: number | null;
  steps: ProgressStep[];
  compatibility: CompatibilityState;
  compatibilityNote: string;
  reportAvailable: boolean;
  onOpenReport: () => void;
}) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-stone-900">Agent status</h2>
            <p className="text-sm text-stone-500">Live readout from the current session.</p>
          </div>
          {isThinking ? <Loader2 className="h-5 w-5 animate-spin text-teal-600" /> : <CheckCircle2 className="h-5 w-5 text-green-600" />}
        </div>

        <div className="space-y-3">
          <StatusRow label="Current stage" value={stageLabel(phase, activeTool, isThinking)} />
          <StatusRow label="Current budget" value={budget === null ? "Not set" : formatRm(budget)} />
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-bold tracking-tight text-stone-900">Tool progress</h2>
        <div className="space-y-3">
          {steps.map((step) => (
            <div key={step.id} className="flex items-start gap-3 rounded-lg border border-stone-100 bg-stone-50 p-3">
              <StepIcon status={step.status} />
              <div className="min-w-0">
                <p className="font-semibold text-stone-800">{step.label}</p>
                {step.detail && <p className="mt-0.5 text-sm text-stone-500">{step.detail}</p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <CompatibilityFlag status={compatibility} note={compatibilityNote} />

      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-bold tracking-tight text-stone-900">Report</h2>
        <button
          type="button"
          disabled={!reportAvailable}
          onClick={onOpenReport}
          className={cn(
            "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold",
            reportAvailable
              ? "bg-teal-600 text-white hover:bg-teal-700"
              : "cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-400"
          )}
        >
          <FileText className="h-4 w-4" />
          {reportAvailable ? "Open report" : "Report pending"}
        </button>
      </section>
    </aside>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-stone-100 bg-stone-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 font-semibold text-stone-900">{value}</p>
    </div>
  );
}

function CompatibilityFlag({ status, note }: { status: CompatibilityState; note: string }) {
  const isOk = status === "ok";
  const needsReview = status === "review";

  return (
    <section
      className={cn(
        "rounded-xl border p-5 shadow-sm",
        isOk && "border-green-200 bg-green-50 text-green-800",
        needsReview && "border-amber-200 bg-amber-50 text-amber-800",
        status === "pending" && "border-stone-200 bg-white text-stone-700"
      )}
    >
      <div className="flex items-start gap-3">
        {isOk && <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />}
        {needsReview && <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />}
        {status === "pending" && <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-stone-400" />}
        <div>
          <h2 className="font-bold">
            {isOk ? "Compatibility clear" : needsReview ? "Compatibility review" : "Compatibility pending"}
          </h2>
          <p className="mt-1 text-sm leading-6">{note}</p>
        </div>
      </div>
    </section>
  );
}

function StepIcon({ status }: { status: ProgressStep["status"] }) {
  if (status === "done") return <CheckCircle2 className="mt-0.5 h-5 w-5 text-green-600" />;
  if (status === "in_progress") return <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-teal-600" />;
  return <Clock3 className={cn("mt-0.5 h-5 w-5", status === "error" ? "text-red-600" : "text-stone-400")} />;
}

function stageLabel(phase: Phase, activeTool: string | null, isThinking: boolean) {
  if (activeTool) return toolLabel(activeTool);
  if (isThinking) return "Reading the conversation";
  if (phase === "plan") return "Planning starter kit";
  if (phase === "search") return "Reviewing research";
  if (phase === "deliver") return "Report stage";
  return "Discovery";
}

function toolLabel(tool: string) {
  const labels: Record<string, string> = {
    generate_starter_kit: "Designing starter kit",
    search_products: "Searching products",
    search_places: "Searching nearby places",
    optimize_budget: "Checking budget fit",
    generate_report: "Generating report",
  };
  return labels[tool] ?? "Using backend tools";
}

function extractBudgetFromUserText(text: string) {
  const normalized = text.replace(/,/g, "");
  const explicitRm = normalized.match(/RM\s*([0-9]+(?:\.[0-9]+)?)/i);
  if (explicitRm) return Number(explicitRm[1]);

  const budgetPhrase = normalized.match(/(?:budget|spend|afford|below|under|around|about)\D{0,24}([0-9]+(?:\.[0-9]+)?)/i);
  if (budgetPhrase) return Number(budgetPhrase[1]);

  return null;
}
