import React, { useEffect, useState } from "react";
import {
  Cpu,
  Repeat,
  BarChart3,
  GitBranch,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Clock,
  FileDown,
  AlertTriangle,
  Database,
  Play,
  Unlock,
} from "lucide-react";
import { jsPDF } from "jspdf";

export type AgentStatus = "Idle" | "Drafting" | "Waiting for Human Approval" | "Done";
export type SolutionSize = "Small" | "Medium" | "Large" | "Mega";
export type DraftStatus = "DRAFT" | "Waiting for Human Approval" | "NEEDS_REVISION" | "PUBLISHED";

export interface ServiceItem {
  id: string;
  departmentId: string;
  name: string;
  priceUsd: number;
  priceCents: number;
  description: string;
}

export interface DepartmentItem {
  id: string;
  name: string;
  description: string;
  agentAssistant: string;
  humanReviewer: string;
  openApiSource: string;
  services: ServiceItem[];
  status: AgentStatus;
  realOrdersCount: number;
  realRevenueUsd: number;
  verifiedForFilter: boolean;
}

export interface SolutionDraft {
  id: string;
  departmentId: string;
  departmentName: string;
  title: string;
  size: SolutionSize;
  sizeLabel: string;
  priceUsd: number;
  priceCents: number;
  description: string;
  steps: string[];
  problemFoundFromApi: string;
  reviewerNotes: string;
  honestAdCopy: string;
  status: DraftStatus;
  createdAt: string;
  approvedAt: string | null;
}

export interface PlatformState {
  paystack: {
    connected: boolean;
    publicKey: string;
    secretConfigured: boolean;
    mode: "NOT_CONNECTED" | "TEST" | "LIVE";
    statusText: string;
    balanceUsd: number | null;
    balanceDisplay: string;
    testPaymentVerified: boolean;
    readyForLive: boolean;
  };
  metrics: {
    realOrders: number;
    realRevenueUsd: number;
    realCustomers: number;
    failedOrders: number;
  };
  scarcity: {
    city: string;
    spotsTotal: number;
    verifiedBusinessesCount: number;
    spotsRemaining: number;
    nextOnboardingBatchIso: string;
  };
  swarms: {
    id: string;
    agentNumber: number;
    name: string;
    role: string;
    status: AgentStatus;
    lastOutput: string;
  }[];
  loopStages: {
    stage: number;
    name: string;
    status: AgentStatus;
    detail: string;
  }[];
  lastLoopRunIso: string | null;
  graphs: {
    lastRefreshIso: string | null;
    worldBank: {
      sourceLabel: string;
      globalGdpDayB: number | null;
      countries: {
        iso3: string;
        name: string;
        gdpBillionsUsd: number | null;
        populationMillions: number | null;
        year: string | null;
      }[];
    };
    openMeteoAccra: {
      sourceLabel: string;
      currentTempC: number | null;
      currentWindKmh: number | null;
      currentPrecipMm: number | null;
      hourlySeries: { hour: string; tempC: number; precipMm: number }[];
    };
    exchangeRate: {
      sourceLabel: string;
      usdToGhs: number | null;
      pairs: { code: string; rate: number }[];
    };
  };
  auditor: {
    lastCheckedAt: string | null;
    status: "NOT_CONNECTED" | "MATCHED" | "MISMATCH_HALTED";
    paystackTxCount: number;
    dbOrderCount: number;
    detail: string;
  };
  departments: DepartmentItem[];
  paystackTestService: ServiceItem;
  drafts: SolutionDraft[];
  orders: {
    id: string;
    dateIso: string;
    customerEmail: string;
    customerName: string;
    departmentName: string;
    serviceId: string;
    serviceName: string;
    amountUsd: number;
    reference: string;
    paystackChannel: string;
    paystackPaidAt: string;
    paystackMode: string;
    status: "Verified" | "Failed";
    failureReason?: string;
  }[];
  workspaces: {
    id: string;
    orderId: string;
    customerEmail: string;
    departmentName: string;
    serviceId: string;
    serviceName: string;
    amountUsd: number;
    reference: string;
    unlockedAt: string;
  }[];
  thirtyBenefits: {
    forUsers: string[];
    forBusiness: string[];
    scarcityAndValue: string[];
    forWorld: string[];
  };
}

declare global {
  interface Window {
    PaystackPop?: {
      setup: (options: {
        key: string;
        email: string;
        amount: number;
        currency: string;
        ref: string;
        metadata?: Record<string, unknown>;
        callback: (response: { reference: string }) => void;
        onClose: () => void;
      }) => { openIframe: () => void };
    };
  }
}

interface OpenWorldSectionProps {
  state: PlatformState;
  searchQuery: string;
  onStateUpdate: (next: PlatformState) => void;
}

function formatCountdown(targetIso: string): string {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);
  return `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

export const OpenWorldSection: React.FC<OpenWorldSectionProps> = ({
  state,
  searchQuery,
  onStateUpdate,
}) => {
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [countdownText, setCountdownText] = useState(() =>
    formatCountdown(state.scarcity.nextOnboardingBatchIso)
  );

  // Draft loop form controls
  const [draftDeptId, setDraftDeptId] = useState("farming");
  const [draftSize, setDraftSize] = useState<SolutionSize>("Medium");
  const [runningDraft, setRunningDraft] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // Checkout Modal / Active Item State
  const [checkoutItem, setCheckoutItem] = useState<{
    id: string;
    name: string;
    priceUsd: number;
    priceCents: number;
    departmentName: string;
  } | null>(null);
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutFeedback, setCheckoutFeedback] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  useEffect(() => {
    const t = setInterval(() => {
      setCountdownText(formatCountdown(state.scarcity.nextOnboardingBatchIso));
    }, 1000);
    return () => clearInterval(t);
  }, [state.scarcity.nextOnboardingBatchIso]);

  const handleRunDraftLoop = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunningDraft(true);
    try {
      const res = await fetch("/api/drafts/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ departmentId: draftDeptId, size: draftSize }),
      });
      const json = await res.json();
      if (json.state) onStateUpdate(json.state);
    } finally {
      setRunningDraft(false);
    }
  };

  const handleApproveDraft = async (draftId: string) => {
    setApprovingId(draftId);
    try {
      const res = await fetch(`/api/drafts/${draftId}/approve`, { method: "POST" });
      const json = await res.json();
      if (json.state) onStateUpdate(json.state);
    } finally {
      setApprovingId(null);
    }
  };

  const handlePaystackBuy = (item: {
    id: string;
    name: string;
    priceUsd: number;
    priceCents: number;
    departmentName: string;
  }) => {
    setCheckoutItem(item);
    setCheckoutFeedback(null);
    const el = document.getElementById("paystack-checkout-panel");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const launchPaystackInline = () => {
    if (!checkoutItem) return;
    setCheckoutFeedback(null);

    if (!buyerEmail.trim().includes("@")) {
      setCheckoutFeedback({ type: "error", text: "Enter a valid email address for your Paystack receipt." });
      return;
    }
    if (!state.paystack.connected || !state.paystack.publicKey) {
      setCheckoutFeedback({
        type: "error",
        text: "Paystack is Not Connected. Add PAYSTACK_PUBLIC_KEY and PAYSTACK_SECRET_KEY in Vercel/server environment variables.",
      });
      return;
    }
    if (!window.PaystackPop) {
      setCheckoutFeedback({
        type: "error",
        text: "Paystack Inline script is still loading. Please retry in a moment.",
      });
      return;
    }

    const ref = `OSK-${checkoutItem.id.toUpperCase()}-${Date.now()}`;
    setCheckoutBusy(true);

    const handler = window.PaystackPop.setup({
      key: state.paystack.publicKey,
      email: buyerEmail.trim(),
      amount: checkoutItem.priceCents,
      currency: "USD",
      ref,
      metadata: {
        itemId: checkoutItem.id,
        email: buyerEmail.trim(),
        customerName: buyerName.trim(),
      },
      callback: async (response: { reference: string }) => {
        try {
          const res = await fetch("/api/paystack/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              reference: response.reference,
              itemId: checkoutItem.id,
              email: buyerEmail.trim(),
              customerName: buyerName.trim(),
            }),
          });
          const data = await res.json();
          if (data.state) onStateUpdate(data.state);
          if (data.unlocked) {
            setCheckoutFeedback({
              type: "success",
              text: `Paystack payment verified ($${checkoutItem.priceUsd} USD, Ref: ${response.reference}). Workspace unlocked & receipt saved!`,
            });
          } else {
            setCheckoutFeedback({
              type: "error",
              text: data.error || "Paystack verification failed. Workspace remains locked.",
            });
          }
        } catch (err: any) {
          setCheckoutFeedback({
            type: "error",
            text: err?.message || "Failed to verify Paystack transaction.",
          });
        } finally {
          setCheckoutBusy(false);
        }
      },
      onClose: () => {
        setCheckoutBusy(false);
        setCheckoutFeedback({
          type: "info",
          text: "Checkout closed before payment completion. Zero charge made.",
        });
      },
    });

    handler.openIframe();
  };

  const downloadPaystackReceiptPdf = (order: PlatformState["orders"][number]) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Oskayi Open World — Official Paystack USD Receipt", 14, 20);
    doc.setFontSize(10);
    doc.text(`Order ID: ${order.id}`, 14, 32);
    doc.text(`Paystack Reference: ${order.reference}`, 14, 38);
    doc.text(`Department: ${order.departmentName}`, 14, 44);
    doc.text(`Service: ${order.serviceName}`, 14, 50);
    doc.text(`Amount Paid: $${order.amountUsd.toFixed(2)} USD (${order.paystackMode.toUpperCase()})`, 14, 56);
    doc.text(`Customer: ${order.customerName} (${order.customerEmail})`, 14, 62);
    doc.text(`Channel: ${order.paystackChannel} | Paid At: ${order.paystackPaidAt}`, 14, 68);
    doc.setFontSize(8);
    doc.text(
      "Oskayi Consult, BN248851025, TIN P0000590118, Act 151, McCarthy Hill, Accra, Ghana, info@oskayi.com, +233 24 490 5505",
      14,
      280,
      { maxWidth: 180 }
    );
    doc.save(`oskayi-receipt-${order.reference}.pdf`);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredDepartments = state.departments.filter((dept) => {
    if (verifiedOnly && !dept.verifiedForFilter) return false;
    if (!q) return true;
    return (
      dept.name.toLowerCase().includes(q) ||
      dept.description.toLowerCase().includes(q) ||
      dept.services.some(
        (s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
      )
    );
  });

  const maxWbGdp = Math.max(
    1,
    ...state.graphs.worldBank.countries.map((c) => c.gdpBillionsUsd || 0)
  );
  const temps = state.graphs.openMeteoAccra.hourlySeries.map((h) => h.tempC);
  const minTemp = temps.length ? Math.min(...temps) : 20;
  const maxTemp = temps.length ? Math.max(...temps) : 35;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* HERO SECTION + REAL SCARCITY & REAL PAYSTACK DB KPIs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-slate-200 pb-6">
          <div className="space-y-2">
            <p className="text-xs font-mono-data font-bold text-slate-500">
              OSKAYI.COM · USD VIA PAYSTACK · REAL LIVE ONLY (NO SIMULATION)
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
              One World. Every Service. Real Help.
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl">
              Real business and personal services across 15 human-reviewed departments, live public
              data from World Bank, Open-Meteo, and ExchangeRate, and secure USD checkout powered
              exclusively by Paystack.
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handlePaystackBuy({
                  id: state.paystackTestService.id,
                  name: state.paystackTestService.name,
                  priceUsd: state.paystackTestService.priceUsd,
                  priceCents: state.paystackTestService.priceCents,
                  departmentName: "Paystack Verification",
                })
              }
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>Run $1 Paystack TEST Payment</span>
            </button>
            <span className="text-xs font-mono-data text-slate-600">
              Launch Status:{" "}
              <strong className={state.paystack.readyForLive ? "text-emerald-700" : "text-amber-700"}>
                {state.paystack.readyForLive ? "Ready for LIVE" : state.paystack.statusText}
              </strong>
            </span>
          </div>
        </div>

        {/* Real DB Metrics + Real Calculated Scarcity Counter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-xs text-slate-500 font-medium">Real Orders (Paystack DB)</p>
            <p className="text-2xl font-extrabold font-mono-data text-slate-950">
              {state.metrics.realOrders}
            </p>
            <p className="text-[11px] font-mono-data text-slate-500">
              Failed attempts: {state.metrics.failedOrders}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-xs text-slate-500 font-medium">Real Revenue USD (Paystack DB)</p>
            <p className="text-2xl font-extrabold font-mono-data text-emerald-700">
              ${state.metrics.realRevenueUsd.toFixed(2)}
            </p>
            <p className="text-[11px] font-mono-data text-slate-500">
              Balance: {state.paystack.balanceDisplay}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-xs text-slate-500 font-medium">Real Customers (Paystack KYC)</p>
            <p className="text-2xl font-extrabold font-mono-data text-slate-950">
              {state.metrics.realCustomers}
            </p>
            <p className="text-[11px] font-mono-data text-slate-500">
              Human-clicked checkout only
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-xs text-slate-500 font-medium">
              Accra Launch Scarcity (Real DB Count)
            </p>
            <p className="text-base font-extrabold font-mono-data text-slate-950">
              {state.scarcity.spotsRemaining} / {state.scarcity.spotsTotal} Verified Spots Left in Accra
            </p>
            <p className="text-[11px] font-mono-data text-slate-600 inline-flex items-center gap-1">
              <Clock className="w-3 h-3 shrink-0" />
              <span>Next batch: {countdownText}</span>
            </p>
          </div>
        </div>
      </section>

      {/* 4 MAIN DASHBOARD CARDS: A) SWARMS, B) LOOPS, C) GRAPHS, D) WORKFLOWS */}
      <section aria-label="Core Platform Cards" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* A) SWARMS */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg font-extrabold text-slate-950 inline-flex items-center gap-2">
              <Cpu className="w-5 h-5" />
              <span>A) Swarms — 6 AI Agent Assistants</span>
            </h2>
            <span className="text-xs font-mono-data text-slate-500">DRAFT ASSISTANTS ONLY</span>
          </div>
          <div className="divide-y divide-slate-200 text-xs">
            {state.swarms.map((ag) => (
              <div key={ag.id} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-950">{ag.name}</span>
                  <span
                    className={`font-mono-data font-bold ${
                      ag.status === "Done"
                        ? "text-emerald-700"
                        : ag.status === "Waiting for Human Approval"
                        ? "text-amber-700"
                        : ag.status === "Drafting"
                        ? "text-sky-700"
                        : "text-slate-500"
                    }`}
                  >
                    {ag.status}
                  </span>
                </div>
                <p className="text-slate-600">{ag.role}</p>
                <p className="text-[11px] font-mono-data text-slate-500">{ag.lastOutput}</p>
              </div>
            ))}
          </div>
        </div>

        {/* B) LOOPS */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg font-extrabold text-slate-950 inline-flex items-center gap-2">
              <Repeat className="w-5 h-5" />
              <span>B) Loops — Human-Gated Pipeline</span>
            </h2>
            <span className="text-xs font-mono-data text-slate-500">Never Auto-Publishes</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
            {state.loopStages.map((st) => (
              <div
                key={st.stage}
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1"
              >
                <div className="flex items-center justify-between font-mono-data text-[10px] text-slate-500">
                  <span>Step {st.stage}</span>
                  <span
                    className={`font-bold ${
                      st.status === "Done"
                        ? "text-emerald-700"
                        : st.status === "Waiting for Human Approval"
                        ? "text-amber-700"
                        : "text-slate-500"
                    }`}
                  >
                    {st.status === "Waiting for Human Approval" ? "Review" : st.status}
                  </span>
                </div>
                <p className="font-bold text-slate-900 leading-tight">{st.name}</p>
              </div>
            ))}
          </div>

          {/* Solution Draft Builder (Small / Medium / Large / Mega) */}
          <form
            onSubmit={handleRunDraftLoop}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
          >
            <p className="font-bold text-slate-900">
              Generate Solution DRAFT (Requires Human Approval Before Paystack Publishing)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={draftDeptId}
                onChange={(e) => setDraftDeptId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                {state.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={draftSize}
                onChange={(e) => setDraftSize(e.target.value as SolutionSize)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                <option value="Small">Small (1-Page Tool — $15)</option>
                <option value="Medium">Medium (Dashboard — $35)</option>
                <option value="Large">Large (Full App — $95)</option>
                <option value="Mega">Mega (Multi-Dept Bundle — $250)</option>
              </select>

              <button
                type="submit"
                disabled={runningDraft}
                className="px-4 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{runningDraft ? "Drafting..." : "Create Draft"}</span>
              </button>
            </div>
          </form>

          {/* Nightly Auditor Card */}
          <div className="p-3.5 rounded-lg border border-slate-200 text-xs space-y-1">
            <div className="flex items-center justify-between font-mono-data">
              <strong className="text-slate-900">Agent 6 Auditor (Paystack vs Oskayi DB)</strong>
              <span
                className={`font-bold ${
                  state.auditor.status === "MATCHED"
                    ? "text-emerald-700"
                    : state.auditor.status === "MISMATCH_HALTED"
                    ? "text-red-700"
                    : "text-amber-700"
                }`}
              >
                {state.auditor.status}
              </span>
            </div>
            <p className="text-slate-600">{state.auditor.detail}</p>
          </div>
        </div>

        {/* C) GRAPHS (LIVE PUBLIC APIS ONLY) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg font-extrabold text-slate-950 inline-flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              <span>C) Graphs — Live Public Open APIs</span>
            </h2>
            <span className="text-xs font-mono-data text-slate-500">
              {state.graphs.worldBank.globalGdpDayB
                ? `World GDP/d: $${state.graphs.worldBank.globalGdpDayB}B`
                : "World Bank Live"}
            </span>
          </div>

          {/* Graph 1: World Bank GDP */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-900">World Bank GDP (USD Billions)</p>
            <div className="space-y-1.5">
              {state.graphs.worldBank.countries.map((c) => {
                const pct = c.gdpBillionsUsd ? Math.max(4, (c.gdpBillionsUsd / maxWbGdp) * 100) : 0;
                return (
                  <div key={c.iso3} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <span className="col-span-3 font-semibold text-slate-700 truncate">
                      {c.name}
                    </span>
                    <div className="col-span-6 h-3 bg-slate-100 rounded overflow-hidden">
                      <div style={{ width: `${pct}%` }} className="h-full bg-slate-900 rounded" />
                    </div>
                    <span className="col-span-3 text-right font-mono-data text-slate-900 font-semibold">
                      {c.gdpBillionsUsd !== null ? `$${c.gdpBillionsUsd.toLocaleString()}B` : "Offline"}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] font-mono-data text-slate-500">
              {state.graphs.worldBank.sourceLabel}
            </p>
          </div>

          {/* Graph 2: Open-Meteo Accra Weather */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <p className="text-xs font-bold text-slate-900">
              Accra Live Weather (
              {state.graphs.openMeteoAccra.currentTempC !== null
                ? `${state.graphs.openMeteoAccra.currentTempC}°C · Wind ${state.graphs.openMeteoAccra.currentWindKmh} km/h`
                : "Offline"}
              )
            </p>
            <div className="h-24 bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-end gap-1.5">
              {state.graphs.openMeteoAccra.hourlySeries.length === 0 ? (
                <p className="text-xs text-slate-400 m-auto">Loading Open-Meteo forecast...</p>
              ) : (
                state.graphs.openMeteoAccra.hourlySeries.map((pt, idx) => {
                  const range = Math.max(1, maxTemp - minTemp);
                  const heightPct = Math.max(18, ((pt.tempC - minTemp) / range) * 80 + 18);
                  return (
                    <div
                      key={idx}
                      title={`${pt.hour}: ${pt.tempC}°C`}
                      className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                    >
                      <span className="text-[9px] font-mono-data text-slate-600">
                        {Math.round(pt.tempC)}°
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full bg-emerald-700 rounded-t"
                      />
                      <span className="text-[9px] font-mono-data text-slate-400">
                        {pt.hour.slice(0, 2)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
            <p className="text-[11px] font-mono-data text-slate-500">
              {state.graphs.openMeteoAccra.sourceLabel}
            </p>
          </div>

          {/* Graph 3: ExchangeRate USD/GHS */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between text-xs">
              <strong className="text-slate-900">Live ExchangeRate USD / GHS</strong>
              <span className="font-mono-data font-bold text-emerald-700">
                {state.graphs.exchangeRate.usdToGhs !== null
                  ? `1 USD = ${state.graphs.exchangeRate.usdToGhs} GHS`
                  : "Offline"}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2 text-center text-xs">
              {state.graphs.exchangeRate.pairs.map((p) => (
                <div key={p.code} className="p-2 rounded bg-slate-50 border border-slate-200">
                  <p className="font-bold text-slate-600">{p.code}</p>
                  <p className="font-mono-data font-extrabold text-slate-950">{p.rate}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] font-mono-data text-slate-500">
              {state.graphs.exchangeRate.sourceLabel}
            </p>
          </div>
        </div>

        {/* D) WORKFLOWS (ALL 15 DEPARTMENTS STATUS & REAL ORDERS) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg font-extrabold text-slate-950 inline-flex items-center gap-2">
              <GitBranch className="w-5 h-5" />
              <span>D) Workflows — 15 Departments</span>
            </h2>
            <span className="text-xs font-mono-data text-slate-500">
              Real Orders From Paystack DB
            </span>
          </div>
          <div className="divide-y divide-slate-200 text-xs max-h-[410px] overflow-y-auto pr-1">
            {state.departments.map((dept) => (
              <div key={dept.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-950">{dept.name}</span>
                  <span className="text-[11px] text-slate-500 ml-2">
                    ({dept.humanReviewer})
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono-data shrink-0">
                  <span className="text-slate-600">{dept.realOrdersCount} Orders</span>
                  <span
                    className={`font-bold ${
                      dept.status === "Done"
                        ? "text-emerald-700"
                        : dept.status === "Waiting for Human Approval"
                        ? "text-amber-700"
                        : "text-slate-500"
                    }`}
                  >
                    {dept.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HUMAN APPROVAL QUEUE FOR AGENT DRAFTS (Small / Medium / Large / Mega) */}
      {state.drafts.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg font-extrabold text-slate-950">
              Agent Solution Drafts &amp; Human Review Queue
            </h2>
            <span className="text-xs font-mono-data text-slate-500">
              {state.drafts.length} draft(s) · Never published without Human Approval
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.drafts.map((drf) => (
              <div
                key={drf.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-950 text-sm">{drf.title}</span>
                  <span className="font-mono-data font-bold text-emerald-700">
                    ${drf.priceUsd} USD
                  </span>
                </div>
                <p className="text-slate-600">{drf.description}</p>
                <p className="text-[11px] font-mono-data text-slate-500">
                  Research Signal: {drf.problemFoundFromApi}
                </p>
                {drf.status === "PUBLISHED" ? (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <p className="text-[11px] text-emerald-800 font-medium">
                      Agent 4 Honest Ad: &quot;{drf.honestAdCopy}&quot;
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handlePaystackBuy({
                          id: drf.id,
                          name: drf.title,
                          priceUsd: drf.priceUsd,
                          priceCents: drf.priceCents,
                          departmentName: drf.departmentName,
                        })
                      }
                      className="px-4 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Buy Approved Solution (${drf.priceUsd} USD via Paystack)</span>
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span className="font-mono-data font-bold text-amber-700">{drf.status}</span>
                    <button
                      type="button"
                      disabled={approvingId === drf.id}
                      onClick={() => handleApproveDraft(drf.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve &amp; Publish to Paystack</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ALL 15 DEPARTMENTS MARKETPLACE (3 SERVICES EACH + USD PAYSTACK BUY BUTTONS) */}
      <section aria-label="All 15 Departments" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-950">
              All 15 Service Departments ({filteredDepartments.length} Shown)
            </h2>
            <p className="text-xs text-slate-600">
              Every service has an exact USD price, Agent Assistant, Human Reviewer, and real
              Paystack checkout button.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg px-3.5 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
            />
            <span>Verified Only ({state.departments.filter((d) => d.verifiedForFilter).length})</span>
          </label>
        </div>

        {filteredDepartments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            No departments match your current search or Verified Only filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDepartments.map((dept) => (
              <div
                key={dept.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-950">{dept.name}</h3>
                    <span className="text-[11px] font-mono-data font-bold text-slate-500">
                      {dept.realOrdersCount} Real Orders
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{dept.description}</p>
                  <div className="text-[11px] text-slate-500 space-y-0.5 pt-1">
                    <div>
                      <strong>Assistant:</strong> {dept.agentAssistant}
                    </div>
                    <div>
                      <strong>Human Reviewer:</strong> {dept.humanReviewer}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 border-t border-slate-200 pt-2">
                  {dept.services.map((svc) => (
                    <div key={svc.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{svc.name}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          {svc.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handlePaystackBuy({
                            id: svc.id,
                            name: svc.name,
                            priceUsd: svc.priceUsd,
                            priceCents: svc.priceCents,
                            departmentName: dept.name,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold font-mono-data whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Pay ${svc.priceUsd}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* REAL PAYSTACK CHECKOUT + VERIFIED ORDERS, RECEIPTS & UNLOCKED WORKSPACES */}
      <section
        id="paystack-checkout-panel"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <p className="text-xs font-mono-data text-slate-500">PAYSTACK USD CHECKOUT ONLY</p>
            <h2 className="text-lg font-extrabold text-slate-950 mt-0.5">
              {checkoutItem ? checkoutItem.name : "Select Any Service Above to Pay"}
            </h2>
            {checkoutItem && (
              <p className="text-sm font-mono-data font-bold text-emerald-700 mt-1">
                ${checkoutItem.priceUsd.toFixed(2)} USD ({checkoutItem.departmentName})
              </p>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="buyer-name" className="block font-bold text-slate-800 mb-1">
                Full Name / Business Name
              </label>
              <input
                id="buyer-name"
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Kwame Mensah"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="buyer-email" className="block font-bold text-slate-800 mb-1">
                Customer Email (Required for Paystack Receipt &amp; Workspace)
              </label>
              <input
                id="buyer-email"
                type="email"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="buyer@company.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <button
              type="button"
              disabled={!checkoutItem || checkoutBusy}
              onClick={launchPaystackInline}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <CreditCard className="w-4 h-4" />
              <span>
                {checkoutBusy
                  ? "Verifying on Backend..."
                  : checkoutItem
                  ? `Pay $${checkoutItem.priceUsd} USD via Paystack`
                  : "Click Pay on Any Service First"}
              </span>
            </button>

            <p className="text-[11px] font-mono-data text-slate-500">
              Paystack Env: <strong>{state.paystack.statusText}</strong> · Only real Paystack-verified
              USD charges unlock workspaces.
            </p>

            {checkoutFeedback && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  checkoutFeedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : checkoutFeedback.type === "error"
                    ? "bg-red-50 border-red-200 text-red-900"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                {checkoutFeedback.type === "error" && (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{checkoutFeedback.text}</span>
              </div>
            )}
          </div>
        </div>

        {/* Real Verified Orders, Paystack Receipts & Unlocked Workspaces */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg font-extrabold text-slate-950 inline-flex items-center gap-2">
              <Database className="w-5 h-5" />
              <span>Paystack Verified Orders &amp; Unlocked Workspaces</span>
            </h2>
            <span className="text-xs font-mono-data text-slate-500">
              {state.workspaces.length} Unlocked
            </span>
          </div>

          {state.orders.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">
              0 orders in Paystack DB. Complete a real Paystack USD checkout to unlock your
              workspace and download your official Paystack receipt.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold">Service</th>
                    <th className="py-2.5 px-3 font-semibold">Customer</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Amount USD</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-2.5 px-3 font-mono-data text-slate-500 whitespace-nowrap">
                        {new Date(ord.dateIso).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {ord.serviceName}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{ord.customerEmail}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold">
                        ${ord.amountUsd.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-3 font-bold ${
                          ord.status === "Verified" ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {ord.status === "Verified" ? (
                          <span className="inline-flex items-center gap-1">
                            <Unlock className="w-3.5 h-3.5" />
                            Verified
                          </span>
                        ) : (
                          "Failed"
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {ord.status === "Verified" ? (
                          <button
                            type="button"
                            onClick={() => downloadPaystackReceiptPdf(ord)}
                            className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <FileDown className="w-3 h-3" />
                            <span>PDF</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 30 BENEFITS LANDING SECTION */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-2xl font-extrabold text-slate-950">
            30 Benefits of Oskayi Open World
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Built for Users, Businesses, Verified Scarcity, and the Global Economy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-slate-950 border-b border-slate-200 pb-1.5">
              For Users (1–15)
            </h3>
            <ul className="space-y-1.5 text-slate-700">
              {state.thirtyBenefits.forUsers.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-slate-950 border-b border-slate-200 pb-1.5">
              For Business (16–20)
            </h3>
            <ul className="space-y-1.5 text-slate-700">
              {state.thirtyBenefits.forBusiness.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-slate-950 border-b border-slate-200 pb-1.5">
              Scarcity &amp; Value (21–25)
            </h3>
            <ul className="space-y-1.5 text-slate-700">
              {state.thirtyBenefits.scarcityAndValue.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-slate-950 border-b border-slate-200 pb-1.5">
              For World (26–30)
            </h3>
            <ul className="space-y-1.5 text-slate-700">
              {state.thirtyBenefits.forWorld.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
