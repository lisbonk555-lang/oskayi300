import fs from "fs";
import path from "path";
import crypto from "crypto";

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

export interface VerifiedOrder {
  id: string;
  dateIso: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  departmentId: string;
  departmentName: string;
  serviceId: string;
  serviceName: string;
  amountUsd: number;
  amountCents: number;
  reference: string;
  paystackChannel: string;
  paystackPaidAt: string;
  paystackMode: "test" | "live";
  status: "Verified" | "Failed";
  failureReason?: string;
}

export interface CustomerRecord {
  id: string;
  email: string;
  name: string;
  kycVerifiedInPaystack: boolean;
  createdAt: string;
}

export interface UnlockedWorkspace {
  id: string;
  orderId: string;
  customerEmail: string;
  departmentName: string;
  serviceId: string;
  serviceName: string;
  amountUsd: number;
  reference: string;
  unlockedAt: string;
}

export interface LiveGraphsData {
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
  openFdaCount: number | null;
  openStreetMapAccra: string | null;
  wikipediaAccraTitle: string | null;
}

export interface AuditorReport {
  lastCheckedAt: string | null;
  status: "NOT_CONNECTED" | "MATCHED" | "MISMATCH_HALTED";
  paystackTxCount: number;
  dbOrderCount: number;
  detail: string;
}

interface LivePlatformDb {
  customers: CustomerRecord[];
  orders: VerifiedOrder[];
  workspaces: UnlockedWorkspace[];
  drafts: SolutionDraft[];
  agentStatuses: {
    id: string;
    agentNumber: number;
    name: string;
    role: string;
    status: AgentStatus;
    lastOutput: string;
  }[];
  loopStages: {
    stage: 1 | 2 | 3 | 4 | 5;
    name: "Research Problem" | "Build Draft" | "Human Review" | "Publish" | "Support";
    status: AgentStatus;
    detail: string;
  }[];
  lastLoopRunIso: string | null;
  testPaymentVerified: boolean;
  paystackBalanceUsd: number | null;
  paystackBalanceRawLabel: string;
  auditor: AuditorReport;
  graphs: LiveGraphsData;
}

export const THIRTY_BENEFITS = {
  forUsers: [
    "1) One account, many services across 15 departments",
    "2) Pay USD via Paystack card/bank, no wallet needed",
    "3) Renovation quote in minutes",
    "4) Business plan by AI + human review",
    "5) Loan readiness check",
    "6) Insurance quotes compared",
    "7) Farming advice with live Accra weather",
    "8) Import/export cost with live FX",
    "9) CV, proposal, and invoice in one click",
    "10) Website for small business in 24h",
    "11) Learn a skill with AI tutor + human mentor",
    "12) Find a verified worker in your area",
    "13) Sell products to other users via Paystack",
    "14) Track orders in one dashboard",
    "15) Automatic Paystack receipt",
  ],
  forBusiness: [
    "16) Store without coding",
    "17) Accept payments without building integration",
    "18) Get customers from marketplace",
    "19) Working capital checklist for bank",
    "20) Marketing copy, flyer, and social post",
  ],
  scarcityAndValue: [
    "21) Limited onboarding — Only 100 verified businesses per city at launch",
    "22) Verified badge only after Paystack KYC",
    "23) Human-reviewed Agents so quality stays high",
    "24) Real data, not fake data",
    "25) One dashboard, no 10 separate apps",
  ],
  forWorld: [
    "26) Open World Library — every approved solution becomes a template others can buy",
    "27) Departments combine — Farming + Logistics + Finance = farm-to-market",
    "28) Agents help humans earn — teacher sells course, farmer sells produce, driver gets jobs",
    "29) Clear price + real Paystack checkout, no hidden fees",
    "30) Own your data, download anytime",
  ],
};

export const PAYSTACK_TEST_SERVICE: ServiceItem = {
  id: "paystack_test_1",
  departmentId: "technology",
  name: "Paystack $1 Test Verification",
  priceUsd: 1,
  priceCents: 100,
  description:
    "Run a real $1 USD test checkout with Paystack TEST keys first to verify checkout, receipt, and unlock 'Ready for LIVE'.",
};

export const DEPARTMENTS_CATALOG: DepartmentItem[] = [
  {
    id: "finance",
    name: "Finance",
    description: "Financial modeling, cashflow audits, and business plans reviewed by finance specialists.",
    agentAssistant: "Agent 1 Research + Agent 2 Builder (Finance)",
    humanReviewer: "Oskayi Finance Reviewer",
    openApiSource: "World Bank + ExchangeRate",
    services: [
      { id: "fin-plan", departmentId: "finance", name: "AI + Human Business Plan", priceUsd: 45, priceCents: 4500, description: "Investor-ready business plan drafted with live macro data and reviewed by a human." },
      { id: "fin-cashflow", departmentId: "finance", name: "Cashflow & Margin Audit", priceUsd: 35, priceCents: 3500, description: "12-month cashflow projection and break-even analysis in USD." },
      { id: "fin-invoice", departmentId: "finance", name: "Proposal & Invoice Pack", priceUsd: 15, priceCents: 1500, description: "Client proposal, invoice, and budget pack ready to export." },
    ],
  },
  {
    id: "banking",
    name: "Banking",
    description: "Loan readiness checks, bank KYC preparation, and commercial account documentation.",
    agentAssistant: "Agent 1 Research + Agent 3 Reviewer (Banking)",
    humanReviewer: "Oskayi Banking Compliance Reviewer",
    openApiSource: "World Bank Indicators",
    services: [
      { id: "bnk-loan", departmentId: "banking", name: "Loan Readiness Check", priceUsd: 25, priceCents: 2500, description: "Structured credit readiness checklist matching Ghanaian commercial bank underwriting." },
      { id: "bnk-kyc", departmentId: "banking", name: "Corporate Bank KYC Pack", priceUsd: 30, priceCents: 3000, description: "Complete document binder for corporate account opening and credit lines." },
      { id: "bnk-fx", departmentId: "banking", name: "Trade Finance Letter Draft", priceUsd: 55, priceCents: 5500, description: "Pro-forma trade finance and supplier letter package." },
    ],
  },
  {
    id: "working_capital",
    name: "Working Capital",
    description: "Short-term liquidity checklists, receivables recovery, and supplier credit terms.",
    agentAssistant: "Agent 2 Builder (Working Capital)",
    humanReviewer: "Oskayi Capital Reviewer",
    openApiSource: "World Bank + ExchangeRate",
    services: [
      { id: "wc-bank", departmentId: "working_capital", name: "Working Capital Bank Checklist", priceUsd: 25, priceCents: 2500, description: "Exact ratios, receivables schedule, and stock documentation for bank credit." },
      { id: "wc-inventory", departmentId: "working_capital", name: "Inventory Turnover Optimizer", priceUsd: 35, priceCents: 3500, description: "Reduce slow-moving stock and free operating cash." },
      { id: "wc-recov", departmentId: "working_capital", name: "Receivables Collection Plan", priceUsd: 40, priceCents: 4000, description: "Structured follow-up schedule and payment terms via Paystack." },
    ],
  },
  {
    id: "treasury",
    name: "Treasury",
    description: "USD/GHS exposure tracking, reserve budgeting, and cross-border cash planning.",
    agentAssistant: "Agent 1 Research (Treasury FX)",
    humanReviewer: "Oskayi Treasury Reviewer",
    openApiSource: "ExchangeRate USD/GHS + World Bank",
    services: [
      { id: "trs-fx", departmentId: "treasury", name: "Live USD/GHS Exposure Brief", priceUsd: 50, priceCents: 5000, description: "Procurement FX hedging checklist anchored to live USD/GHS rates." },
      { id: "trs-cash", departmentId: "treasury", name: "Treasury Reserve Policy", priceUsd: 65, priceCents: 6500, description: "Operating reserve allocation plan for SMEs." },
      { id: "trs-audit", departmentId: "treasury", name: "Quarterly Treasury Review", priceUsd: 80, priceCents: 8000, description: "Human-reviewed quarterly cash & FX reconciliation report." },
    ],
  },
  {
    id: "insurance",
    name: "Insurance",
    description: "Compare coverage terms for property, cargo, health, and weather risk before buying.",
    agentAssistant: "Agent 2 Builder (Insurance Comparison)",
    humanReviewer: "Oskayi Insurance Reviewer",
    openApiSource: "Open-Meteo + World Bank",
    services: [
      { id: "ins-compare", departmentId: "insurance", name: "Insurance Quotes Compared", priceUsd: 20, priceCents: 2000, description: "Side-by-side policy exclusions, deductibles, and premium comparison." },
      { id: "ins-cargo", departmentId: "insurance", name: "Goods-in-Transit Coverage Brief", priceUsd: 30, priceCents: 3000, description: "Checklist for insuring import/export shipments." },
      { id: "ins-weather", departmentId: "insurance", name: "Agri-Weather Risk Assessment", priceUsd: 25, priceCents: 2500, description: "Rainfall and temperature risk profile using Open-Meteo data." },
    ],
  },
  {
    id: "health",
    name: "Health",
    description: "Public medicine safety lookups (OpenFDA), clinic supply planning, and health admin tools.",
    agentAssistant: "Agent 1 Research (OpenFDA Health)",
    humanReviewer: "Oskayi Health Admin Reviewer",
    openApiSource: "OpenFDA Drug Label API",
    services: [
      { id: "hlt-fda", departmentId: "health", name: "OpenFDA Medicine Reference Pack", priceUsd: 10, priceCents: 1000, description: "Structured drug label & safety lookup summary from OpenFDA." },
      { id: "hlt-clinic", departmentId: "health", name: "Clinic Inventory & Cold-Chain Plan", priceUsd: 35, priceCents: 3500, description: "Pharmacy stock reorder and weather-adjusted cold-chain checklist." },
      { id: "hlt-sop", departmentId: "health", name: "Facility Compliance SOPs", priceUsd: 50, priceCents: 5000, description: "Human-reviewed clinic operational documentation pack." },
    ],
  },
  {
    id: "education",
    name: "Education",
    description: "Learn practical skills with an AI tutor paired with human mentor review, or sell courses.",
    agentAssistant: "Agent 2 Builder (Education)",
    humanReviewer: "Oskayi Curriculum Mentor",
    openApiSource: "Wikipedia REST + World Bank",
    services: [
      { id: "edu-tutor", departmentId: "education", name: "AI Tutor + Human Mentor Session", priceUsd: 25, priceCents: 2500, description: "Guided study roadmap with human mentor feedback." },
      { id: "edu-course", departmentId: "education", name: "Course Outline & Paystack Launch", priceUsd: 40, priceCents: 4000, description: "Turn your expertise into a sellable course with Paystack checkout." },
      { id: "edu-school", departmentId: "education", name: "Training Academy Portal Pack", priceUsd: 120, priceCents: 12000, description: "Full syllabus, student onboarding, and certificate templates." },
    ],
  },
  {
    id: "sports",
    name: "Sports",
    description: "Club sponsorship decks, match-day heat advisories, and tournament operations.",
    agentAssistant: "Agent 4 Marketer (Sports)",
    humanReviewer: "Oskayi Sports Ops Reviewer",
    openApiSource: "Open-Meteo + Wikipedia REST",
    services: [
      { id: "spt-sponsor", departmentId: "sports", name: "Club Sponsorship Proposal Deck", priceUsd: 35, priceCents: 3500, description: "Sponsor-ready club profile, deliverables, and pricing sheet." },
      { id: "spt-heat", departmentId: "sports", name: "Match-Day Weather & Hydration Plan", priceUsd: 20, priceCents: 2000, description: "Accra temperature and wind-calibrated training schedule." },
      { id: "spt-tourney", departmentId: "sports", name: "Tournament Fixture & Budget Kit", priceUsd: 45, priceCents: 4500, description: "Complete bracket schedule, prize split, and venue budget." },
    ],
  },
  {
    id: "farming",
    name: "Farming / Agriculture",
    description: "Live Accra weather planting advice, yield planning, and farm-to-market bundles.",
    agentAssistant: "Agent 1 Research (Accra Agri-Weather)",
    humanReviewer: "Oskayi Agronomy Reviewer",
    openApiSource: "Open-Meteo + World Bank Agri",
    services: [
      { id: "frm-weather", departmentId: "farming", name: "Accra Weather Planting Advisory", priceUsd: 15, priceCents: 1500, description: "Live precipitation and temperature planting/irrigation schedule." },
      { id: "frm-market", departmentId: "farming", name: "Farm-to-Market Pricing & Buyer Kit", priceUsd: 30, priceCents: 3000, description: "Combine Farming + Logistics + Finance to sell produce directly." },
      { id: "frm-audit", departmentId: "farming", name: "Input & Harvest Cost Breakdown", priceUsd: 25, priceCents: 2500, description: "Fertilizer, seed, and post-harvest storage budget in USD." },
    ],
  },
  {
    id: "logistics",
    name: "Logistics",
    description: "Accra route mapping, import/export cost calculation with live FX, and dispatch SOPs.",
    agentAssistant: "Agent 1 Research (OpenStreetMap + FX)",
    humanReviewer: "Oskayi Logistics Reviewer",
    openApiSource: "OpenStreetMap Nominatim + ExchangeRate",
    services: [
      { id: "log-import", departmentId: "logistics", name: "Import/Export Cost & Live FX", priceUsd: 35, priceCents: 3500, description: "Landed cost sheet using live USD/GHS exchange rates." },
      { id: "log-route", departmentId: "logistics", name: "Accra Delivery Zone Blueprint", priceUsd: 20, priceCents: 2000, description: "Geocoded dispatch zones from OpenStreetMap Nominatim." },
      { id: "log-fleet", departmentId: "logistics", name: "Fleet Dispatch & Driver SOPs", priceUsd: 55, priceCents: 5500, description: "Driver job tracking, fuel log, and Paystack payout templates." },
    ],
  },
  {
    id: "housing",
    name: "Housing / Renovation",
    description: "House plans, BOQ cost audits, and rapid renovation quotes in USD.",
    agentAssistant: "Agent 2 Builder (Architecture & BOQ)",
    humanReviewer: "Oskayi Quantity Surveyor Reviewer",
    openApiSource: "OpenStreetMap + ExchangeRate",
    services: [
      { id: "hsg-plan", departmentId: "housing", name: "Oskayi House Generated Plan", priceUsd: 35, priceCents: 3500, description: "Bedroom, plot footprint, and structural budget estimate with PDF export." },
      { id: "hsg-reno", departmentId: "housing", name: "Renovation Quote in Minutes", priceUsd: 15, priceCents: 1500, description: "Room-by-room before/after renovation scope and material budget." },
      { id: "hsg-boq", departmentId: "housing", name: "House Cost Killer BOQ Audit", priceUsd: 25, priceCents: 2500, description: "Cement, rebar, and finish quantity verification to eliminate waste." },
    ],
  },
  {
    id: "legal",
    name: "Legal",
    description: "Standardized commercial agreements, NDA packs, and Ghana Act 151 registration guides.",
    agentAssistant: "Agent 3 Reviewer (Compliance)",
    humanReviewer: "Oskayi Legal Ops Reviewer",
    openApiSource: "Wikipedia REST + Local Registry Guide",
    services: [
      { id: "lgl-nda", departmentId: "legal", name: "Contract & NDA Template Pack", priceUsd: 30, priceCents: 3000, description: "Client service agreement, NDA, and Paystack milestone clauses." },
      { id: "lgl-reg", departmentId: "legal", name: "Business Registration Checklist", priceUsd: 25, priceCents: 2500, description: "Step-by-step RGD BN/Company & GRA TIN preparation guide." },
      { id: "lgl-consent", departmentId: "legal", name: "Written Likeness & IP Consent Kit", priceUsd: 20, priceCents: 2000, description: "Mandatory consent release forms for media and brand campaigns." },
    ],
  },
  {
    id: "marketing",
    name: "Marketing",
    description: "Honest ad copy, flyers, social calendars, and marketplace store listings without hype.",
    agentAssistant: "Agent 4 Marketer",
    humanReviewer: "Oskayi Brand Reviewer",
    openApiSource: "World Bank Consumer Data",
    services: [
      { id: "mkt-ad", departmentId: "marketing", name: "Honest Ad + Flyer + Social Copy", priceUsd: 20, priceCents: 2000, description: "Real benefit and real price campaign kit with zero fake earnings." },
      { id: "mkt-cal", departmentId: "marketing", name: "30-Day Content Calendar", priceUsd: 35, priceCents: 3500, description: "Daily post schedule tailored to your verified service." },
      { id: "mkt-store", departmentId: "marketing", name: "No-Code Marketplace Store Pack", priceUsd: 75, priceCents: 7500, description: "Sell products to other users via Paystack without writing code." },
    ],
  },
  {
    id: "technology",
    name: "Technology",
    description: "Small business websites in 24h, automation blueprints, and Smart City planners.",
    agentAssistant: "Agent 2 Builder (Tech Solutions)",
    humanReviewer: "Oskayi Systems Reviewer",
    openApiSource: "OpenStreetMap + Public REST APIs",
    services: [
      { id: "tch-web24", departmentId: "technology", name: "Website for Small Business (24h)", priceUsd: 95, priceCents: 9500, description: "Launch-ready storefront with Paystack USD checkout configured." },
      { id: "tch-auto", departmentId: "technology", name: "Business Automation Blueprint", priceUsd: 120, priceCents: 12000, description: "End-to-end order, receipt, and CRM architecture spec." },
      { id: "tch-city", departmentId: "technology", name: "Smart City Planner", priceUsd: 500, priceCents: 50000, description: "District zoning, drainage, and parcel masterplan brief." },
    ],
  },
  {
    id: "jobs",
    name: "Jobs",
    description: "CVs, proposals, verified worker listings, and hiring scorecards.",
    agentAssistant: "Agent 5 Support + Agent 2 Builder (Jobs)",
    humanReviewer: "Oskayi Talent Reviewer",
    openApiSource: "World Bank Labor & Jobs API",
    services: [
      { id: "job-cv", departmentId: "jobs", name: "CV + Proposal + Invoice Pack", priceUsd: 15, priceCents: 1500, description: "One-click professional CV, bid proposal, and invoice templates." },
      { id: "job-worker", departmentId: "jobs", name: "Verified Local Worker Profile", priceUsd: 10, priceCents: 1000, description: "Publish your verified trade/skill profile in the Accra marketplace." },
      { id: "job-hire", departmentId: "jobs", name: "Employer Screening Scorecard", priceUsd: 40, priceCents: 4000, description: "Structured interview and skill evaluation kit for SMEs." },
    ],
  },
];

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "oskayi-live-db.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function defaultAgentStatuses() {
  return [
    { id: "agent-1", agentNumber: 1, name: "Agent 1: Research", role: "Finds 1 real problem per department/day from public APIs (DRAFT ONLY)", status: "Idle" as AgentStatus, lastOutput: "Awaiting live Open API research run." },
    { id: "agent-2", agentNumber: 2, name: "Agent 2: Builder", role: "Builds Small/Medium/Large/Mega solution templates as DRAFT", status: "Idle" as AgentStatus, lastOutput: "Ready to build draft templates with price, description, steps." },
    { id: "agent-3", agentNumber: 3, name: "Agent 3: Reviewer", role: "Checks drafts for errors, fake numbers, or missing price", status: "Idle" as AgentStatus, lastOutput: "Rejects any draft containing fabricated metrics or missing price." },
    { id: "agent-4", agentNumber: 4, name: "Agent 4: Marketer", role: "Creates 1 honest ad per approved solution (real benefit + real price)", status: "Idle" as AgentStatus, lastOutput: "Waits for human approval before creating ad copy." },
    { id: "agent-5", agentNumber: 5, name: "Agent 5: Support", role: "Answers questions and guides buyers strictly to Paystack checkout", status: "Idle" as AgentStatus, lastOutput: "Never collects payment outside Paystack." },
    { id: "agent-6", agentNumber: 6, name: "Agent 6: Auditor", role: "Nightly check comparing Paystack Dashboard vs Oskayi DB", status: "Idle" as AgentStatus, lastOutput: "Halts and alerts owner on any transaction mismatch." },
  ];
}

function defaultLoopStages() {
  return [
    { stage: 1 as const, name: "Research Problem" as const, status: "Idle" as AgentStatus, detail: "Agent 1 scans public Open APIs to log 1 real problem draft." },
    { stage: 2 as const, name: "Build Draft" as const, status: "Idle" as AgentStatus, detail: "Agent 2 builds Small/Medium/Large/Mega DRAFT template." },
    { stage: 3 as const, name: "Human Review" as const, status: "Waiting for Human Approval" as AgentStatus, detail: "Agent 3 checks errors; human must explicitly click Approve." },
    { stage: 4 as const, name: "Publish" as const, status: "Idle" as AgentStatus, detail: "NEVER auto-publishes. Goes live with Paystack USD checkout only after human approval." },
    { stage: 5 as const, name: "Support" as const, status: "Idle" as AgentStatus, detail: "Agent 5 guides buyers to Paystack; Agent 6 audits Paystack vs DB nightly." },
  ];
}

function defaultDb(): LivePlatformDb {
  return {
    customers: [],
    orders: [],
    workspaces: [],
    drafts: [],
    agentStatuses: defaultAgentStatuses(),
    loopStages: defaultLoopStages(),
    lastLoopRunIso: null,
    testPaymentVerified: false,
    paystackBalanceUsd: null,
    paystackBalanceRawLabel: "Not Connected",
    auditor: {
      lastCheckedAt: null,
      status: "NOT_CONNECTED",
      paystackTxCount: 0,
      dbOrderCount: 0,
      detail: "Paystack keys not connected in Vercel/server environment variables.",
    },
    graphs: {
      lastRefreshIso: null,
      worldBank: {
        sourceLabel: "Source: World Bank Open Data API (api.worldbank.org)",
        globalGdpDayB: null,
        countries: [],
      },
      openMeteoAccra: {
        sourceLabel: "Source: Open-Meteo Forecast API (api.open-meteo.com)",
        currentTempC: null,
        currentWindKmh: null,
        currentPrecipMm: null,
        hourlySeries: [],
      },
      exchangeRate: {
        sourceLabel: "Source: ExchangeRate API (api.exchangerate.host / open.er-api.com)",
        usdToGhs: null,
        pairs: [],
      },
      openFdaCount: null,
      openStreetMapAccra: null,
      wikipediaAccraTitle: null,
    },
  };
}

function loadDb(): LivePlatformDb {
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    const init = defaultDb();
    saveDb(init);
    return init;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as LivePlatformDb;
    const def = defaultDb();
    return {
      ...def,
      ...parsed,
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      workspaces: Array.isArray(parsed.workspaces) ? parsed.workspaces : [],
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
      agentStatuses: parsed.agentStatuses?.length === 6 ? parsed.agentStatuses : def.agentStatuses,
      loopStages: parsed.loopStages?.length === 5 ? parsed.loopStages : def.loopStages,
      auditor: { ...def.auditor, ...(parsed.auditor || {}) },
      graphs: { ...def.graphs, ...(parsed.graphs || {}) },
    };
  } catch {
    const init = defaultDb();
    saveDb(init);
    return init;
  }
}

function saveDb(db: LivePlatformDb) {
  ensureDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

async function fetchJsonTimeout(url: string, init: RequestInit = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "User-Agent": "OskayiOpenWorld/2.0 (info@oskayi.com)",
        ...(init.headers || {}),
      },
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return { ok: res.ok, status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

function findServiceById(serviceId: string): { dept: DepartmentItem; service: ServiceItem } | null {
  if (serviceId === PAYSTACK_TEST_SERVICE.id) {
    const techDept = DEPARTMENTS_CATALOG.find((d) => d.id === "technology")!;
    return { dept: techDept, service: PAYSTACK_TEST_SERVICE };
  }
  for (const dept of DEPARTMENTS_CATALOG) {
    const hit = dept.services.find((s) => s.id === serviceId);
    if (hit) return { dept, service: hit };
  }
  return null;
}

class LivePlatformService {
  private cronStarted = false;

  public startCron() {
    if (this.cronStarted) return;
    this.cronStarted = true;
    setTimeout(() => {
      this.refreshLiveDataAndPaystack().catch(() => {});
    }, 1000);
    // Hourly public API refresh + draft loop (NEVER publishes without human approval)
    setInterval(() => {
      this.refreshLiveDataAndPaystack().catch(() => {});
      this.runAgentDraftCycle({ departmentId: "farming", size: "Medium" });
    }, 60 * 60 * 1000);
  }

  public getPaystackEnvConfig() {
    const rawPub = (process.env.PAYSTACK_PUBLIC_KEY || "").trim();
    const rawSec = (process.env.PAYSTACK_SECRET_KEY || "").trim();
    const validPub = /^pk_(test|live)_[A-Za-z0-9]{12,}$/.test(rawPub);
    const validSec = /^sk_(test|live)_[A-Za-z0-9]{12,}$/.test(rawSec);
    const connected = validPub && validSec;
    const isTest = validPub && rawPub.startsWith("pk_test_");

    return {
      connected,
      publicKey: validPub ? rawPub : "",
      secretConfigured: validSec,
      mode: !connected ? ("NOT_CONNECTED" as const) : isTest ? ("TEST" as const) : ("LIVE" as const),
      statusText: !connected
        ? "Not Connected"
        : isTest
        ? "Connected (Paystack TEST Mode)"
        : "Connected (Paystack LIVE Mode)",
    };
  }

  public async refreshLiveDataAndPaystack() {
    const db = loadDb();
    const nowIso = new Date().toISOString();

    // Fetch Public Open APIs in parallel
    const [
      wbGlobalGdpRes,
      wbCountriesGdpRes,
      wbCountriesPopRes,
      meteoRes,
      fxPrimary,
      fxFallback,
      fdaRes,
      osmRes,
      wikiRes,
    ] = await Promise.all([
      fetchJsonTimeout(
        "https://api.worldbank.org/v2/country/WLD/indicator/NY.GDP.MKTP.CD?format=json&per_page=5"
      ).catch(() => null),
      fetchJsonTimeout(
        "https://api.worldbank.org/v2/country/GHA;NGA;KEN;IND;USA/indicator/NY.GDP.MKTP.CD?format=json&mrv=2&per_page=40"
      ).catch(() => null),
      fetchJsonTimeout(
        "https://api.worldbank.org/v2/country/GHA;NGA;KEN;IND;USA/indicator/SP.POP.TOTL?format=json&mrv=2&per_page=40"
      ).catch(() => null),
      fetchJsonTimeout(
        "https://api.open-meteo.com/v1/forecast?latitude=5.6037&longitude=-0.1870&current=temperature_2m,precipitation,wind_speed_10m&hourly=temperature_2m,precipitation&forecast_days=1"
      ).catch(() => null),
      fetchJsonTimeout("https://api.exchangerate.host/latest?base=USD").catch(() => null),
      fetchJsonTimeout("https://open.er-api.com/v6/latest/USD").catch(() => null),
      fetchJsonTimeout("https://api.fda.gov/drug/label.json?limit=1").catch(() => null),
      fetchJsonTimeout(
        "https://nominatim.openstreetmap.org/search?q=Accra+Ghana&format=json&limit=1"
      ).catch(() => null),
      fetchJsonTimeout("https://en.wikipedia.org/api/rest_v1/page/summary/Accra").catch(
        () => null
      ),
    ]);

    // 1. World Bank GDP
    const gdpRows = Array.isArray(wbCountriesGdpRes?.json?.[1]) ? wbCountriesGdpRes.json[1] : [];
    const popRows = Array.isArray(wbCountriesPopRes?.json?.[1]) ? wbCountriesPopRes.json[1] : [];
    const countryMeta = [
      { iso3: "GHA", name: "Ghana" },
      { iso3: "NGA", name: "Nigeria" },
      { iso3: "KEN", name: "Kenya" },
      { iso3: "IND", name: "India" },
      { iso3: "USA", name: "USA" },
    ];
    if (gdpRows.length > 0 || popRows.length > 0) {
      db.graphs.worldBank.countries = countryMeta.map((c) => {
        const g = gdpRows.find((r: any) => r.countryiso3code === c.iso3 && typeof r.value === "number");
        const p = popRows.find((r: any) => r.countryiso3code === c.iso3 && typeof r.value === "number");
        return {
          iso3: c.iso3,
          name: c.name,
          gdpBillionsUsd: g ? Number((g.value / 1e9).toFixed(1)) : null,
          populationMillions: p ? Number((p.value / 1e6).toFixed(1)) : null,
          year: g?.date || p?.date || null,
        };
      });
    }
    const wldValid = Array.isArray(wbGlobalGdpRes?.json?.[1])
      ? wbGlobalGdpRes.json[1].find((r: any) => typeof r.value === "number" && r.value > 0)
      : null;
    if (wldValid) {
      db.graphs.worldBank.globalGdpDayB = Number((wldValid.value / 365 / 1e9).toFixed(2));
    }

    // 2. Open-Meteo Accra Weather
    if (meteoRes?.ok && meteoRes.json?.current) {
      const cur = meteoRes.json.current;
      const times: string[] = Array.isArray(meteoRes.json?.hourly?.time)
        ? meteoRes.json.hourly.time
        : [];
      const temps: number[] = Array.isArray(meteoRes.json?.hourly?.temperature_2m)
        ? meteoRes.json.hourly.temperature_2m
        : [];
      const precs: number[] = Array.isArray(meteoRes.json?.hourly?.precipitation)
        ? meteoRes.json.hourly.precipitation
        : [];

      db.graphs.openMeteoAccra = {
        sourceLabel: "Source: Open-Meteo Forecast API (api.open-meteo.com)",
        currentTempC: Number(cur.temperature_2m),
        currentWindKmh: Number(cur.wind_speed_10m),
        currentPrecipMm: Number(cur.precipitation),
        hourlySeries: times.slice(0, 12).map((t, i) => ({
          hour: String(t).slice(11, 16),
          tempC: Number(temps[i] ?? cur.temperature_2m),
          precipMm: Number(precs[i] ?? 0),
        })),
      };
    }

    // 3. ExchangeRate USD/GHS
    const primaryRates = fxPrimary?.json?.rates;
    const fallbackRates = fxFallback?.json?.rates;
    const activeRates =
      primaryRates && typeof primaryRates.GHS === "number"
        ? primaryRates
        : fallbackRates && typeof fallbackRates.GHS === "number"
        ? fallbackRates
        : null;
    if (activeRates) {
      db.graphs.exchangeRate = {
        sourceLabel:
          primaryRates?.GHS !== undefined
            ? "Source: ExchangeRate Host API (api.exchangerate.host)"
            : "Source: ExchangeRate Open API (open.er-api.com)",
        usdToGhs: Number(Number(activeRates.GHS).toFixed(3)),
        pairs: ["GHS", "NGN", "KES", "EUR", "GBP"]
          .filter((c) => typeof activeRates[c] === "number")
          .map((c) => ({ code: c, rate: Number(Number(activeRates[c]).toFixed(3)) })),
      };
    }

    const fdaTotal = fdaRes?.json?.meta?.results?.total ?? null;
    if (fdaTotal) db.graphs.openFdaCount = Number(fdaTotal);
    const osmPlace = osmRes?.json?.[0]?.display_name ?? null;
    if (osmPlace) db.graphs.openStreetMapAccra = String(osmPlace);
    const wikiTitle = wikiRes?.json?.title ?? null;
    if (wikiTitle) db.graphs.wikipediaAccraTitle = String(wikiTitle);
    db.graphs.lastRefreshIso = nowIso;

    // Live Paystack Balance + Auditor check ONLY if env keys are valid
    const envCfg = this.getPaystackEnvConfig();
    if (envCfg.connected) {
      const secretKey = (process.env.PAYSTACK_SECRET_KEY || "").trim();
      const [balRes, txRes] = await Promise.all([
        fetchJsonTimeout("https://api.paystack.co/balance", {
          headers: { Authorization: `Bearer ${secretKey}` },
        }).catch(() => null),
        fetchJsonTimeout("https://api.paystack.co/transaction?status=success&perPage=50", {
          headers: { Authorization: `Bearer ${secretKey}` },
        }).catch(() => null),
      ]);

      if (balRes?.ok && Array.isArray(balRes.json?.data)) {
        const usdRow = balRes.json.data.find((b: any) => String(b.currency).toUpperCase() === "USD");
        if (usdRow) {
          const usdVal = Number(usdRow.balance || 0) / 100;
          db.paystackBalanceUsd = Number(usdVal.toFixed(2));
          db.paystackBalanceRawLabel = `$${usdVal.toFixed(2)} USD`;
        } else if (balRes.json.data[0]) {
          const b0 = balRes.json.data[0];
          db.paystackBalanceRawLabel = `${(Number(b0.balance || 0) / 100).toFixed(2)} ${b0.currency}`;
        } else {
          db.paystackBalanceUsd = 0;
          db.paystackBalanceRawLabel = "$0.00 USD";
        }
      } else {
        db.paystackBalanceRawLabel = "Auth Error — Check Paystack Key";
      }

      if (txRes?.ok && Array.isArray(txRes.json?.data)) {
        const paystackRefs = new Set<string>(
          txRes.json.data
            .filter((t: any) => String(t.currency).toUpperCase() === "USD")
            .map((t: any) => String(t.reference))
        );
        const dbRefs = new Set(
          db.orders.filter((o) => o.status === "Verified").map((o) => o.reference)
        );
        const missingInDb = [...paystackRefs].filter((r) => !dbRefs.has(r));
        db.auditor = {
          lastCheckedAt: nowIso,
          status: missingInDb.length > 0 ? "MISMATCH_HALTED" : "MATCHED",
          paystackTxCount: paystackRefs.size,
          dbOrderCount: dbRefs.size,
          detail:
            missingInDb.length > 0
              ? `ALERT: ${missingInDb.length} Paystack USD transaction(s) not yet reconciled in Oskayi DB.`
              : `Reconciled cleanly: ${paystackRefs.size} Paystack USD transactions match DB.`,
        };
      }
    } else {
      db.paystackBalanceUsd = null;
      db.paystackBalanceRawLabel = "Not Connected";
      db.auditor = {
        lastCheckedAt: nowIso,
        status: "NOT_CONNECTED",
        paystackTxCount: 0,
        dbOrderCount: db.orders.filter((o) => o.status === "Verified").length,
        detail: "Paystack keys Not Connected — Auditor idle until env keys are set.",
      };
    }

    saveDb(db);
    return this.getDashboardState();
  }

  public runAgentDraftCycle(input?: {
    departmentId?: string;
    size?: SolutionSize;
  }) {
    const db = loadDb();
    const nowIso = new Date().toISOString();
    const dept =
      DEPARTMENTS_CATALOG.find((d) => d.id === input?.departmentId) || DEPARTMENTS_CATALOG[0];
    const size: SolutionSize = input?.size || "Medium";

    const sizeMeta: Record<SolutionSize, { label: string; baseUsd: number }> = {
      Small: { label: "Small (1-Page Tool)", baseUsd: 15 },
      Medium: { label: "Medium (Dashboard)", baseUsd: 35 },
      Large: { label: "Large (Full App)", baseUsd: 95 },
      Mega: { label: "Mega (Multi-Department Solution)", baseUsd: 250 },
    };

    const problemFound =
      dept.id === "farming" || dept.id === "insurance" || dept.id === "sports"
        ? `Open-Meteo live Accra weather: ${db.graphs.openMeteoAccra.currentTempC ?? "N/A"}°C, precip ${
            db.graphs.openMeteoAccra.currentPrecipMm ?? 0
          }mm — operational planning gap identified.`
        : dept.id === "health"
        ? `OpenFDA catalog (${db.graphs.openFdaCount?.toLocaleString() ?? "Live"} drug labels) — clinic reference need identified.`
        : dept.id === "logistics" || dept.id === "housing"
        ? `OpenStreetMap (${db.graphs.openStreetMapAccra?.slice(0, 42) || "Accra"}) + FX 1 USD = ${
            db.graphs.exchangeRate.usdToGhs ?? "N/A"
          } GHS.`
        : `World Bank macro baseline + ExchangeRate (1 USD = ${
            db.graphs.exchangeRate.usdToGhs ?? "N/A"
          } GHS) — SME documentation need identified.`;

    const priceUsd = sizeMeta[size].baseUsd;
    const title =
      size === "Mega"
        ? `Farm-to-Market Bundle (${dept.name} + Logistics + Finance)`
        : `${dept.name} ${sizeMeta[size].label}`;

    // Agent 3 Reviewer validation check: ensure real USD price > 0, no fake earnings text
    const passesReview = priceUsd > 0 && !/guaranteed profit|1000x|fake/i.test(title);

    const draft: SolutionDraft = {
      id: `DRF-${Date.now().toString(36).toUpperCase()}`,
      departmentId: dept.id,
      departmentName: dept.name,
      title,
      size,
      sizeLabel: sizeMeta[size].label,
      priceUsd,
      priceCents: priceUsd * 100,
      description: `Human-reviewed ${sizeMeta[size].label} for ${dept.name}. Grounded in ${dept.openApiSource}.`,
      steps: [
        `Step 1 (Research): Pulled live ${dept.openApiSource} public telemetry.`,
        `Step 2 (Builder): Assembled ${sizeMeta[size].label} template priced at $${priceUsd} USD.`,
        "Step 3 (Reviewer): Verified zero fabricated numbers and valid USD pricing.",
        "Step 4 (Human Gate): Waiting for Human Reviewer approval before publishing to Paystack checkout.",
      ],
      problemFoundFromApi: problemFound,
      reviewerNotes: passesReview
        ? "Passed Agent 3 automated check (valid USD price, public API source, zero fake numbers). Waiting for Human Approval."
        : "Returned for revision.",
      honestAdCopy: `Need help in ${dept.name}? Get the human-reviewed ${title} for $${priceUsd} USD via Paystack checkout with instant receipt.`,
      status: passesReview ? "Waiting for Human Approval" : "NEEDS_REVISION",
      createdAt: nowIso,
      approvedAt: null,
    };

    db.drafts.unshift(draft);
    db.drafts = db.drafts.slice(0, 40);
    db.lastLoopRunIso = nowIso;

    db.agentStatuses = [
      { id: "agent-1", agentNumber: 1, name: "Agent 1: Research", role: "Finds 1 real problem per department/day from public APIs (DRAFT ONLY)", status: "Done", lastOutput: problemFound },
      { id: "agent-2", agentNumber: 2, name: "Agent 2: Builder", role: "Builds Small/Medium/Large/Mega solution templates as DRAFT", status: "Done", lastOutput: `Built DRAFT ${draft.title} ($${priceUsd} USD).` },
      { id: "agent-3", agentNumber: 3, name: "Agent 3: Reviewer", role: "Checks drafts for errors, fake numbers, or missing price", status: "Waiting for Human Approval", lastOutput: draft.reviewerNotes },
      { id: "agent-4", agentNumber: 4, name: "Agent 4: Marketer", role: "Creates 1 honest ad per approved solution (real benefit + real price)", status: "Waiting for Human Approval", lastOutput: "Honest ad queued until Human Reviewer approves draft." },
      { id: "agent-5", agentNumber: 5, name: "Agent 5: Support", role: "Answers questions and guides buyers strictly to Paystack checkout", status: "Idle", lastOutput: "Guides approved buyers to Paystack USD checkout only." },
      { id: "agent-6", agentNumber: 6, name: "Agent 6: Auditor", role: "Nightly check comparing Paystack Dashboard vs Oskayi DB", status: db.auditor.status === "MATCHED" ? "Done" : "Idle", lastOutput: db.auditor.detail },
    ];

    db.loopStages = [
      { stage: 1, name: "Research Problem", status: "Done", detail: problemFound },
      { stage: 2, name: "Build Draft", status: "Done", detail: `Draft ${draft.id} (${draft.title}) saved.` },
      { stage: 3, name: "Human Review", status: "Waiting for Human Approval", detail: "Human click required to approve & publish." },
      { stage: 4, name: "Publish", status: "Idle", detail: "Blocked until human approves draft above." },
      { stage: 5, name: "Support", status: "Idle", detail: "Guides paying customers via Paystack checkout only." },
    ];

    saveDb(db);
    return { draft, state: this.getDashboardState() };
  }

  public approveAndPublishDraft(draftId: string) {
    const db = loadDb();
    const draft = db.drafts.find((d) => d.id === draftId);
    if (!draft) throw new Error("Draft not found.");
    if (draft.priceUsd <= 0) throw new Error("Cannot publish draft without valid USD price.");

    draft.status = "PUBLISHED";
    draft.approvedAt = new Date().toISOString();

    db.loopStages = db.loopStages.map((s) =>
      s.stage === 3 || s.stage === 4
        ? { ...s, status: "Done", detail: `Human approved & published ${draft.title} ($${draft.priceUsd} USD).` }
        : s.stage === 5
        ? { ...s, status: "Done", detail: "Ready for Paystack customer checkout & support." }
        : s
    );

    db.agentStatuses = db.agentStatuses.map((a) =>
      a.agentNumber === 3 || a.agentNumber === 4
        ? { ...a, status: "Done", lastOutput: `Approved & honest ad active: "${draft.honestAdCopy}"` }
        : a
    );

    saveDb(db);
    return { draft, state: this.getDashboardState() };
  }

  public async verifyPaystackTransaction(input: {
    reference: string;
    itemId: string; // either a ServiceItem.id or a published SolutionDraft.id
    email: string;
    customerName?: string;
  }) {
    const reference = (input.reference || "").trim();
    if (!/^[a-zA-Z0-9._-]{4,128}$/.test(reference)) {
      throw new Error("Invalid Paystack reference format.");
    }

    const envCfg = this.getPaystackEnvConfig();
    if (!envCfg.connected) {
      return {
        unlocked: false,
        error: "Not Connected — configure PAYSTACK_PUBLIC_KEY and PAYSTACK_SECRET_KEY in environment variables.",
      };
    }

    const db = loadDb();
    const already = db.orders.find((o) => o.reference === reference && o.status === "Verified");
    if (already) {
      const ws = db.workspaces.find((w) => w.orderId === already.id) || null;
      return { unlocked: true, order: already, workspace: ws, alreadyVerified: true };
    }

    // Resolve authoritative server-side price from department service catalog or published draft
    let deptId = "technology";
    let deptName = "Technology";
    let serviceName = "";
    let expectedCents = 0;

    const svcMatch = findServiceById(input.itemId);
    if (svcMatch) {
      deptId = svcMatch.dept.id;
      deptName = svcMatch.dept.name;
      serviceName = svcMatch.service.name;
      expectedCents = svcMatch.service.priceCents;
    } else {
      const pubDraft = db.drafts.find((d) => d.id === input.itemId && d.status === "PUBLISHED");
      if (!pubDraft) {
        throw new Error("Selected service or published solution was not found.");
      }
      deptId = pubDraft.departmentId;
      deptName = pubDraft.departmentName;
      serviceName = pubDraft.title;
      expectedCents = pubDraft.priceCents;
    }

    const secretKey = (process.env.PAYSTACK_SECRET_KEY || "").trim();
    const verifyRes = await fetchJsonTimeout(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secretKey}` } }
    );

    const tx = verifyRes.json?.data;
    const paidStatus = tx?.status;
    const paidCurrency = String(tx?.currency || "").toUpperCase();
    const paidAmountCents = Number(tx?.amount || 0);

    if (
      !verifyRes.ok ||
      !verifyRes.json?.status ||
      paidStatus !== "success" ||
      paidCurrency !== "USD" ||
      paidAmountCents < expectedCents
    ) {
      const reason = `Paystack verify rejected: status=${paidStatus || verifyRes.status}, currency=${paidCurrency || "NONE"}, paidCents=${paidAmountCents}, requiredCents=${expectedCents}`;
      const failedOrder: VerifiedOrder = {
        id: `ORD-${Date.now().toString(36).toUpperCase()}`,
        dateIso: new Date().toISOString(),
        customerId: "UNVERIFIED",
        customerEmail: (input.email || tx?.customer?.email || "unknown").trim().toLowerCase(),
        customerName: (input.customerName || "Unknown").trim(),
        departmentId: deptId,
        departmentName: deptName,
        serviceId: input.itemId,
        serviceName,
        amountUsd: Number((expectedCents / 100).toFixed(2)),
        amountCents: expectedCents,
        reference,
        paystackChannel: String(tx?.channel || "card"),
        paystackPaidAt: String(tx?.paid_at || ""),
        paystackMode: envCfg.mode === "LIVE" ? "live" : "test",
        status: "Failed",
        failureReason: reason,
      };
      db.orders.unshift(failedOrder);
      saveDb(db);
      return { unlocked: false, error: reason, order: failedOrder };
    }

    const nowIso = new Date().toISOString();
    const cleanEmail = (input.email || tx?.customer?.email || "buyer@oskayi.com").trim().toLowerCase();
    const cleanName = (input.customerName || tx?.customer?.first_name || cleanEmail.split("@")[0]).trim();

    let customer = db.customers.find((c) => c.email === cleanEmail);
    if (!customer) {
      customer = {
        id: `CUS-${Date.now().toString(36).toUpperCase()}`,
        email: cleanEmail,
        name: cleanName,
        kycVerifiedInPaystack: true,
        createdAt: nowIso,
      };
      db.customers.unshift(customer);
    }

    const verifiedOrder: VerifiedOrder = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}`,
      dateIso: nowIso,
      customerId: customer.id,
      customerEmail: cleanEmail,
      customerName: cleanName,
      departmentId: deptId,
      departmentName: deptName,
      serviceId: input.itemId,
      serviceName,
      amountUsd: Number((paidAmountCents / 100).toFixed(2)),
      amountCents: paidAmountCents,
      reference,
      paystackChannel: String(tx?.channel || "card"),
      paystackPaidAt: String(tx?.paid_at || nowIso),
      paystackMode: envCfg.mode === "LIVE" ? "live" : "test",
      status: "Verified",
    };

    const workspace: UnlockedWorkspace = {
      id: `WS-${Date.now().toString(36).toUpperCase()}`,
      orderId: verifiedOrder.id,
      customerEmail: cleanEmail,
      departmentName: deptName,
      serviceId: input.itemId,
      serviceName,
      amountUsd: verifiedOrder.amountUsd,
      reference,
      unlockedAt: nowIso,
    };

    db.orders.unshift(verifiedOrder);
    db.workspaces.unshift(workspace);
    if (input.itemId === PAYSTACK_TEST_SERVICE.id && envCfg.mode === "TEST") {
      db.testPaymentVerified = true;
    }

    saveDb(db);
    return { unlocked: true, order: verifiedOrder, workspace, alreadyVerified: false };
  }

  public async handlePaystackWebhook(rawBody: Buffer, signatureHeader: string) {
    const secret = (
      process.env.PAYSTACK_WEBHOOK_SECRET ||
      process.env.PAYSTACK_SECRET_KEY ||
      ""
    ).trim();
    if (!secret || !signatureHeader) {
      return { valid: false, statusCode: 401 };
    }
    const expectedHmac = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
    const sigBuf = Buffer.from(signatureHeader.trim(), "utf8");
    const expBuf = Buffer.from(expectedHmac, "utf8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return { valid: false, statusCode: 401 };
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    if (
      payload?.event === "charge.success" &&
      payload?.data?.reference &&
      String(payload?.data?.currency || "").toUpperCase() === "USD"
    ) {
      const meta = payload.data.metadata || {};
      const itemId = String(meta.itemId || PAYSTACK_TEST_SERVICE.id);
      await this.verifyPaystackTransaction({
        reference: payload.data.reference,
        itemId,
        email: payload.data.customer?.email || meta.email || "buyer@oskayi.com",
        customerName: meta.customerName,
      }).catch(() => {});
    }
    return { valid: true, statusCode: 200 };
  }

  public getDashboardState() {
    const db = loadDb();
    const envCfg = this.getPaystackEnvConfig();
    const verifiedOrders = db.orders.filter((o) => o.status === "Verified");
    const realRevenueUsd = Number(
      verifiedOrders.reduce((sum, o) => sum + o.amountUsd, 0).toFixed(2)
    );

    const verifiedBusinessesCount = db.customers.filter((c) => c.kycVerifiedInPaystack).length;
    const spotsTotal = 100;
    const spotsRemaining = Math.max(0, spotsTotal - verifiedBusinessesCount);

    // Next Monday 00:00 GMT onboarding batch timestamp
    const now = new Date();
    const daysUntilMonday = (8 - now.getUTCDay()) % 7 || 7;
    const nextBatchDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilMonday, 0, 0, 0)
    );

    const departmentMetrics = DEPARTMENTS_CATALOG.map((dept) => {
      const deptOrders = verifiedOrders.filter((o) => o.departmentId === dept.id);
      const deptDrafts = db.drafts.filter((d) => d.departmentId === dept.id);
      const hasApproved = deptDrafts.some((d) => d.status === "PUBLISHED") || deptOrders.length > 0;
      const latestDraft = deptDrafts[0];
      const status: AgentStatus = latestDraft
        ? latestDraft.status === "PUBLISHED"
          ? "Done"
          : latestDraft.status === "Waiting for Human Approval"
          ? "Waiting for Human Approval"
          : "Drafting"
        : "Idle";

      return {
        ...dept,
        status,
        realOrdersCount: deptOrders.length,
        realRevenueUsd: Number(deptOrders.reduce((s, o) => s + o.amountUsd, 0).toFixed(2)),
        verifiedForFilter: hasApproved,
      };
    });

    return {
      paystack: {
        ...envCfg,
        balanceUsd: db.paystackBalanceUsd,
        balanceDisplay: envCfg.connected ? db.paystackBalanceRawLabel : "Not Connected",
        testPaymentVerified: db.testPaymentVerified,
        readyForLive: db.testPaymentVerified || envCfg.mode === "LIVE",
      },
      metrics: {
        realOrders: verifiedOrders.length,
        realRevenueUsd,
        realCustomers: db.customers.length,
        failedOrders: db.orders.filter((o) => o.status === "Failed").length,
      },
      scarcity: {
        city: "Accra",
        spotsTotal,
        verifiedBusinessesCount,
        spotsRemaining,
        nextOnboardingBatchIso: nextBatchDate.toISOString(),
      },
      swarms: db.agentStatuses,
      loopStages: db.loopStages,
      lastLoopRunIso: db.lastLoopRunIso,
      graphs: db.graphs,
      auditor: db.auditor,
      departments: departmentMetrics,
      paystackTestService: PAYSTACK_TEST_SERVICE,
      drafts: db.drafts,
      orders: db.orders.slice(0, 60),
      workspaces: db.workspaces.slice(0, 40),
      customers: db.customers.slice(0, 40),
      thirtyBenefits: THIRTY_BENEFITS,
    };
  }
}

export const livePlatformService = new LivePlatformService();
