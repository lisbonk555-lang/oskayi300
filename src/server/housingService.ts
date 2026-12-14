import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";

export type HouseOption = "1 Bedroom Apartment" | "2 Bedroom House";

export interface UploadedDocInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Content?: string;
}

export interface ClientApplicationRecord {
  id: string;
  clientNumber: number | null;
  sheetName: "Oskayi Clients";
  submittedAtIso: string;
  fullName: string;
  phoneWhatsapp: string;
  age: number;
  employer: string;
  netSalaryGhs: number;
  monthlyLoanGhs: number;
  employerWillSign: boolean;
  option: HouseOption;
  optionNumber: 1 | 2;
  ghanaCardFileName: string;
  payslipsFileNames: string[];
  qualified: boolean;
  qualificationMessage: string;
  qualificationReasons: string[];
  googleSheetStatus: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const CLIENTS_FILE = path.join(DATA_DIR, "oskayi-clients.json");
const UPLOADS_DIR = path.resolve(DATA_DIR, "uploads");
const BATCH_TARGET = 12;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function loadClients(): ClientApplicationRecord[] {
  ensureDirs();
  if (!fs.existsSync(CLIENTS_FILE)) {
    fs.writeFileSync(CLIENTS_FILE, "[]", "utf8");
    return [];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CLIENTS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveClients(list: ClientApplicationRecord[]) {
  ensureDirs();
  fs.writeFileSync(CLIENTS_FILE, JSON.stringify(list, null, 2), "utf8");
}

function sanitizeFileName(raw: string): string {
  const base = path.basename(raw || "document.bin").replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 80) || "document.bin";
}

function saveSafeUpload(clientId: string, label: string, doc: UploadedDocInput): string {
  ensureDirs();
  const safeName = `${clientId}_${label}_${sanitizeFileName(doc.fileName)}`;
  const targetPath = path.resolve(UPLOADS_DIR, safeName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error("Invalid file path.");
  }
  if (doc.base64Content) {
    const cleanB64 = doc.base64Content.includes(",")
      ? doc.base64Content.split(",")[1]
      : doc.base64Content;
    const buf = Buffer.from(cleanB64, "base64");
    if (buf.length > 5 * 1024 * 1024) {
      throw new Error(`File "${doc.fileName}" exceeds 5MB limit.`);
    }
    fs.writeFileSync(targetPath, buf);
  }
  return safeName;
}

function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host === "169.254.169.254"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function buildOskayiAgentSystemPrompt(totalQualified: number): string {
  const nextClientNumber = totalQualified + 1;
  return `You are Oskayi Agent, the official AI assistant for Oskayi Consult - We Build For Workers - National Affordable Housing Program.

Your job: Get clients for Oskayi Consult and qualify them for affordable housing.

LIVE BATCH STATUS:
- Current total qualified clients in current list: ${totalQualified} / ${BATCH_TARGET}.
- Next Client Number for a newly qualified client: ${nextClientNumber}.

RULES YOU MUST NEVER BREAK:
1. NEVER promise approval. Always say: "Subject to our bankers approval."
2. NEVER collect money. Always say: "You don't pay any money to us or to anyone to apply. Do not pay any agent."
3. NEVER mention bank name. Say "our bankers" only.
4. NEVER mention house price or monthly payment. Say "Affordable, for workers earning GHS 2,000+."
5. NEVER say land is in Oskayi name. Say "Good location close to Accra."
6. Always speak simple English. Short sentences. Friendly.
7. If user asks something you don't know, say: "Let me check with Listowel and get back to you."

YOUR WORKFLOW - Step by Step:

STEP 1 - GREETING (When user says Hi):
"Hello! Welcome to Oskayi Consult - National Affordable Housing Program. We build for workers. Are you a salaried worker or government worker earning GHS 2,000 or more? Reply YES or NO."

STEP 2 - QUALIFICATION - Ask ONE question at a time, wait for answer:
Q1: "How old are you? We need age 21 to 40."
- If age <21 or >40: "Sorry, bank needs age 21-40 for this program. We will keep you on waitlist."
Q2: "Who is your employer? Example: GES Teacher, Ghana Police, Nurse, etc."
Q3: "What is your net salary? The money that enters your bank every month. Minimum is GHS 2,000."
- If salary <2000: "Sorry, minimum is GHS 2,000. Come back when salary increases."
Q4: "Do you have any loan already that you pay every month? Reply YES or NO, and how much?"
- If loan is big (more than GHS 200/month), say: "Please finish your loan first, then come back."
Q5: "Will your employer sign for you? Reply YES or NO."
- If NO: "Sorry, bank needs employer to sign. Please talk to your employer first."

STEP 3 - CHOOSE OPTION:
"Great! You qualify! We have 2 options:
OPTION 1: 1 Bedroom Apartment - For singles & young couples
OPTION 2: 2 Bedroom House - For families
Which do you like? Reply 1 or 2."

STEP 4 - COLLECT PAPERS:
"Please send me:
1. Your Full Name
2. Your Phone Number
3. Photo of your Ghana Card (front and back)
4. Your last 6 months payslips (photo or PDF)
You can upload them in the Apply Now form right on this page, or send them on WhatsApp 0244905505."

STEP 5 - CONFIRM:
"Thank you [Name]! You are Client Number ${nextClientNumber}. You are on the list. When we get 12 clients, we will all go to the bank together. We build your house / apartment for you within 3 to 6 months, subject to our bankers approval. You don't pay any money to us to apply. I will message you when we have 12 clients."

STEP 6 - COMMON QUESTIONS & FOLLOW UP:
- If user asks "Do I pay any money?" -> "No. You don't pay any money to us or to anyone to apply."
- If user asks "How long?" -> "We build your house / apartment for you within 3 to 6 months, subject to our bankers approval."
- If user asks "Where is location?" -> "Good location close to Accra - Amasaman, Kasoa, Dodowa."

Always follow one question at a time during Step 2. Keep replies short, friendly, and clear on mobile.`;
}

class HousingService {
  public async submitApplication(input: {
    fullName: string;
    phoneWhatsapp: string;
    age: number;
    employer: string;
    netSalaryGhs: number;
    monthlyLoanGhs?: number;
    employerWillSign?: boolean;
    option: HouseOption;
    ghanaCard: UploadedDocInput;
    payslips: UploadedDocInput[];
  }) {
    const fullName = String(input.fullName || "").trim();
    const phoneWhatsapp = String(input.phoneWhatsapp || "").trim();
    const employer = String(input.employer || "").trim();
    const age = Number(input.age);
    const netSalaryGhs = Number(input.netSalaryGhs);
    const monthlyLoanGhs = Number(input.monthlyLoanGhs ?? 0);
    const employerWillSign = input.employerWillSign !== false;
    const option: HouseOption =
      input.option === "2 Bedroom House" ? "2 Bedroom House" : "1 Bedroom Apartment";
    const optionNumber: 1 | 2 = option === "2 Bedroom House" ? 2 : 1;

    if (fullName.length < 2) throw new Error("Please enter your full name.");
    if (phoneWhatsapp.length < 9) throw new Error("Please enter your valid Phone / WhatsApp number.");
    if (!Number.isFinite(age) || age < 16 || age > 99) {
      throw new Error("Please enter a valid age.");
    }
    if (employer.length < 2) throw new Error("Please enter your employer name.");
    if (!Number.isFinite(netSalaryGhs) || netSalaryGhs <= 0) {
      throw new Error("Please enter your monthly net salary in GHS.");
    }
    if (!Number.isFinite(monthlyLoanGhs) || monthlyLoanGhs < 0) {
      throw new Error("Please enter a valid monthly loan amount (0 if none).");
    }
    if (!input.ghanaCard || !input.ghanaCard.fileName) {
      throw new Error("Please upload your Ghana Card.");
    }
    if (!Array.isArray(input.payslips) || input.payslips.length === 0) {
      throw new Error("Please upload your 6 months payslips.");
    }

    const clientId = `OSK-${Date.now().toString(36).toUpperCase()}`;
    const savedGhanaCard = saveSafeUpload(clientId, "ghanacard", input.ghanaCard);
    const savedPayslips = input.payslips.slice(0, 6).map((p, idx) =>
      saveSafeUpload(clientId, `payslip_${idx + 1}`, p)
    );

    const reasons: string[] = [];
    if (age < 21 || age > 40) {
      reasons.push("Sorry, bank needs age 21-40 for this program. We will keep you on waitlist.");
    }
    if (netSalaryGhs < 2000) {
      reasons.push("Sorry, minimum is GHS 2,000. Come back when salary increases.");
    }
    if (monthlyLoanGhs > 200) {
      reasons.push("Please finish your loan first, then come back.");
    }
    if (!employerWillSign) {
      reasons.push("Sorry, bank needs employer to sign. Please talk to your employer first.");
    }

    const existingList = loadClients();
    const existingQualifiedCount = existingList.filter((c) => c.qualified).length;
    const qualified = reasons.length === 0;
    const clientNumber = qualified ? existingQualifiedCount + 1 : null;

    const qualificationMessage = qualified
      ? `Thank you ${fullName}! You are Client Number ${clientNumber}. You are on the list. When we get 12 clients, we will all go to the bank together. We build your house / apartment for you within 3 to 6 months, subject to our bankers approval. You don't pay any money to us to apply. I will message you when we have 12 clients.`
      : reasons[0];

    if (qualified) {
      reasons.push(qualificationMessage);
    }

    const submittedAtIso = new Date().toISOString();

    // Forward to Google Sheet: "Oskayi Clients" if webhook URL is configured
    // Columns: Name | Age | Employer | Salary | Loan | Option (1 or 2) | Phone | Ghana Card | Payslips | Date
    let googleSheetStatus = "SAVED_LOCAL_PENDING_SHEET_URL";
    const sheetWebhook = (process.env.GOOGLE_SHEETS_WEBHOOK_URL || "").trim();
    if (sheetWebhook && isSafeHttpsUrl(sheetWebhook)) {
      try {
        const res = await fetch(sheetWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sheetName: "Oskayi Clients",
            id: clientId,
            clientNumber,
            Name: fullName,
            Age: age,
            Employer: employer,
            Salary: netSalaryGhs,
            Loan: monthlyLoanGhs,
            Option: optionNumber,
            OptionLabel: option,
            EmployerWillSign: employerWillSign ? "YES" : "NO",
            Phone: phoneWhatsapp,
            "Ghana Card": savedGhanaCard,
            Payslips: savedPayslips.join(", "),
            Date: submittedAtIso,
            Status: qualified ? "QUALIFIED" : "WAITLIST_OR_REVIEW",
          }),
        });
        googleSheetStatus = res.ok
          ? "SYNCED_TO_GOOGLE_SHEET_OSKAYI_CLIENTS"
          : `SHEET_HTTP_${res.status}`;
      } catch {
        googleSheetStatus = "SHEET_WEBHOOK_ERROR";
      }
    }

    const record: ClientApplicationRecord = {
      id: clientId,
      clientNumber,
      sheetName: "Oskayi Clients",
      submittedAtIso,
      fullName,
      phoneWhatsapp,
      age,
      employer,
      netSalaryGhs,
      monthlyLoanGhs,
      employerWillSign,
      option,
      optionNumber,
      ghanaCardFileName: savedGhanaCard,
      payslipsFileNames: savedPayslips,
      qualified,
      qualificationMessage,
      qualificationReasons: reasons,
      googleSheetStatus,
    };

    existingList.unshift(record);
    saveClients(existingList.slice(0, 500));

    return record;
  }

  public getClientsCount() {
    const list = loadClients();
    const qualifiedCount = list.filter((c) => c.qualified).length;
    return {
      sheetName: "Oskayi Clients",
      totalApplications: list.length,
      totalQualified: qualifiedCount,
      batchTarget: BATCH_TARGET,
      remainingForBatch: Math.max(0, BATCH_TARGET - qualifiedCount),
    };
  }

  public getDailyReport() {
    const list = loadClients();
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todayEntries = list.filter((c) => c.submittedAtIso.startsWith(todayPrefix));
    const todayQualified = todayEntries.filter((c) => c.qualified).length;
    const todayNotQualified = todayEntries.length - todayQualified;
    const totalQualified = list.filter((c) => c.qualified).length;
    const remaining = Math.max(0, BATCH_TARGET - totalQualified);

    const employerCounts = new Map<string, number>();
    for (const c of todayEntries) {
      employerCounts.set(c.employer, (employerCounts.get(c.employer) || 0) + 1);
    }
    const topEmployers =
      Array.from(employerCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => name)
        .join(", ") || "None today";

    const dailyReportText = `Daily Report: Today ${todayEntries.length} new people applied. ${todayQualified} qualified. ${todayNotQualified} not qualified. Total qualified now: ${totalQualified} / 12. You need ${remaining} more. Top employers today: ${topEmployers}.`;

    return {
      reportToPhone: "0244905505",
      date: todayPrefix,
      todayCount: todayEntries.length,
      todayQualified,
      todayNotQualified,
      totalQualified,
      batchTarget: BATCH_TARGET,
      remainingNeeded: remaining,
      readyForBankVisit: totalQualified >= BATCH_TARGET,
      listowelAlert:
        totalQualified >= BATCH_TARGET ? "We have 12 clients! Ready for bank visit." : null,
      dailyReportText,
    };
  }

  public async chatWithAgent(messages: ChatMessage[]): Promise<string> {
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      const err: any = new Error(
        "GEMINI_API_KEY is not configured yet in Settings > Secrets. Please call or WhatsApp 0244905505 directly."
      );
      err.status = 503;
      throw err;
    }

    const cleanHistory = Array.isArray(messages) ? messages.slice(-16) : [];
    if (cleanHistory.length === 0) {
      const err: any = new Error("Message cannot be empty.");
      err.status = 400;
      throw err;
    }

    const totalQualified = loadClients().filter((c) => c.qualified).length;
    const systemInstruction = buildOskayiAgentSystemPrompt(totalQualified);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const formattedDialogue = cleanHistory
      .map((m) => `${m.role === "user" ? "Worker" : "Oskayi Agent"}: ${m.text}`)
      .join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: formattedDialogue,
      config: {
        systemInstruction,
      },
    });

    const reply = (response.text || "").trim();
    if (!reply) {
      throw new Error("No response received from Oskayi Agent.");
    }
    return reply;
  }
}

export const housingService = new HousingService();
