import React, { useState } from "react";
import {
  Phone,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  Home,
  Users,
  Upload,
  Menu,
  X,
  AlertTriangle,
} from "lucide-react";
import { ChatWidget } from "./components/ChatWidget";

type HouseOption = "1 Bedroom Apartment" | "2 Bedroom House";

interface UploadedDocPayload {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Content: string;
}

interface ApplicationResult {
  id: string;
  clientNumber: number | null;
  qualified: boolean;
  qualificationMessage: string;
  qualificationReasons: string[];
  googleSheetStatus: string;
  fullName: string;
  age: number;
  employer: string;
  netSalaryGhs: number;
  monthlyLoanGhs: number;
  employerWillSign: boolean;
  option: HouseOption;
}

function readFileAsBase64(file: File): Promise<UploadedDocPayload> {
  return new Promise((resolve, reject) => {
    if (file.size > 4.5 * 1024 * 1024) {
      reject(new Error(`File "${file.name}" is larger than 4.5MB. Please pick a smaller photo or PDF.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        base64Content: String(reader.result || ""),
      });
    };
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Hero & Floor plan images generated via generate_image
  const [heroImgOk, setHeroImgOk] = useState(true);
  const [plan1ImgOk, setPlan1ImgOk] = useState(true);
  const [plan2ImgOk, setPlan2ImgOk] = useState(true);

  // Section 8 Apply Form State
  const [fullName, setFullName] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [age, setAge] = useState("");
  const [employer, setEmployer] = useState("");
  const [netSalaryGhs, setNetSalaryGhs] = useState("");
  const [monthlyLoanGhs, setMonthlyLoanGhs] = useState("0");
  const [employerWillSign, setEmployerWillSign] = useState(true);
  const [option, setOption] = useState<HouseOption>("1 Bedroom Apartment");
  const [ghanaCardFile, setGhanaCardFile] = useState<File | null>(null);
  const [payslipFiles, setPayslipFiles] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<ApplicationResult | null>(null);

  const selectOptionAndScroll = (chosen: HouseOption) => {
    setOption(chosen);
    const el = document.getElementById("apply");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitResult(null);

    if (!fullName.trim() || !phoneWhatsapp.trim() || !age.trim() || !employer.trim() || !netSalaryGhs.trim()) {
      setFormError("Please fill in your Full Name, Phone / WhatsApp, Age, Employer, and Net Salary.");
      return;
    }
    if (!ghanaCardFile) {
      setFormError("Please upload your Ghana Card photo or PDF.");
      return;
    }
    if (payslipFiles.length === 0) {
      setFormError("Please upload your 6 months payslips.");
      return;
    }

    setSubmitting(true);
    try {
      const ghanaCardPayload = await readFileAsBase64(ghanaCardFile);
      const payslipPayloads = await Promise.all(
        payslipFiles.slice(0, 6).map((f) => readFileAsBase64(f))
      );

      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phoneWhatsapp: phoneWhatsapp.trim(),
          age: Number(age),
          employer: employer.trim(),
          netSalaryGhs: Number(netSalaryGhs),
          monthlyLoanGhs: Number(monthlyLoanGhs || 0),
          employerWillSign,
          option,
          ghanaCard: ghanaCardPayload,
          payslips: payslipPayloads,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Could not submit your application. Please try again.");
      } else {
        setSubmitResult(data.application);
      }
    } catch (err: any) {
      setFormError(err?.message || "Something went wrong while uploading your documents.");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappQuickUrl =
    "https://wa.me/233244905505?text=" +
    encodeURIComponent(
      "Hello Oskayi Consult, I want to apply for the National Affordable Housing Program. Here are my details:\nName:\nAge:\nEmployer:\nNet Salary (GHS):\nOption (1 Bedroom Apartment / 2 Bedroom House):"
    );

  const whatsappSubmittedUrl = submitResult
    ? "https://wa.me/233244905505?text=" +
      encodeURIComponent(
        `Hello Oskayi Consult, I just checked my qualification on Oskayi.com (Ref: ${submitResult.id}):\nName: ${submitResult.fullName}\nAge: ${submitResult.age}\nEmployer: ${submitResult.employer}\nNet Salary: GHS ${submitResult.netSalaryGhs}\nOption: ${submitResult.option}`
      )
    : whatsappQuickUrl;

  return (
    <div id="home" className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* GOLD BANNER */}
      <div className="bg-amber-400 text-slate-950 text-center px-4 py-2 text-sm sm:text-base font-extrabold tracking-tight">
        National Affordable Housing Program - We Build For Workers
      </div>

      {/* SECTION 1: TOP BAR */}
      <header className="sticky top-0 z-40 bg-blue-950 text-white border-b border-blue-900">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          <a
            href="#home"
            className="text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            OSKAYI CONSULT
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-base font-semibold text-blue-100">
            <a href="#home" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#houses" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
              Houses
            </a>
            <a href="#how-it-works" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#apply" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
              Apply Now
            </a>
            <a href="#contact" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="tel:+233244905505"
              className="min-h-[42px] px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>Apply Now - Call 0244905505</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg text-white hover:bg-blue-900 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav className="lg:hidden bg-blue-900 border-t border-blue-800 px-4 py-3 flex flex-col gap-2 text-base font-bold">
            {[
              { href: "#home", label: "Home" },
              { href: "#houses", label: "Houses" },
              { href: "#how-it-works", label: "How It Works" },
              { href: "#apply", label: "Apply Now" },
              { href: "#contact", label: "Contact" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-white hover:text-amber-300"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* SECTION 2: HERO */}
        <section className="bg-blue-900 text-white py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <p className="text-base sm:text-lg font-extrabold text-amber-300">
                National Affordable Housing Program - We Build For Workers
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white text-balance">
                STOP PAYING RENT! OWN YOUR OWN HOUSE.
              </h1>
              <p className="text-lg sm:text-xl text-blue-100 leading-relaxed max-w-2xl">
                For All Salaried Workers &amp; Government Workers Nationwide. If you earn GHS 2,000
                or more, you can own a house.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href={whatsappQuickUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-base font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <MessageCircle className="w-5 h-5 shrink-0" />
                  <span>Apply on WhatsApp - 0244905505</span>
                </a>
                <a
                  href="#houses"
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-white hover:bg-amber-50 text-blue-950 text-base font-extrabold inline-flex items-center justify-center whitespace-nowrap"
                >
                  See Floor Plans
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[240px] rounded-2xl overflow-hidden border-2 border-amber-400 bg-blue-950 flex items-center justify-center">
                {heroImgOk ? (
                  <img
                    src="/src/assets/images/hero_workers_house_1797220960135.jpg"
                    alt="Modern affordable worker family home in Ghana"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgOk(false)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-8 text-center space-y-2 text-blue-100">
                    <Home className="w-12 h-12 mx-auto text-amber-400" />
                    <p className="text-lg font-bold">Own Your Own Home</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: WHY OWN? (4 BOXES) */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-blue-950">Why Own?</h2>
              <p className="text-base sm:text-lg text-slate-600">
                Simple reasons why salaried and government workers choose to stop renting.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  title: "Rent is wasted money",
                  detail: "Every year you pay rent, the money is gone forever.",
                },
                {
                  title: "No landlord wahala",
                  detail: "No sudden rent increases or eviction stress for you.",
                },
                {
                  title: "Safe for your family",
                  detail: "Give your spouse and children a permanent home of their own.",
                },
                {
                  title: "Good for retirement",
                  detail: "Retire in peace without worrying about monthly rent.",
                },
              ].map((box, i) => (
                <div
                  key={box.title}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2"
                >
                  <p className="text-sm font-extrabold font-mono-data text-orange-600">
                    0{i + 1}
                  </p>
                  <h3 className="text-xl font-extrabold text-blue-950">{box.title}</h3>
                  <p className="text-base text-slate-600 leading-relaxed">{box.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: 2 OPTIONS */}
        <section id="houses" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-blue-950">
                Choose Your House Option
              </h2>
              <p className="text-base sm:text-lg text-slate-600">
                We build your house or apartment for you within 3 to 6 months.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* OPTION 1 */}
              <div className="border-2 border-blue-900 rounded-2xl overflow-hidden bg-white flex flex-col justify-between">
                <div>
                  <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between gap-2">
                    <h3 className="text-xl sm:text-2xl font-extrabold">
                      OPTION 1: 1 Bedroom Apartment
                    </h3>
                    <span className="text-xs sm:text-sm font-bold text-amber-300">Floor Plan</span>
                  </div>
                  <div className="aspect-[4/3] bg-slate-100 border-b border-slate-200 flex items-center justify-center overflow-hidden">
                    {plan1ImgOk ? (
                      <img
                        src="/src/assets/images/floorplan_1bed_apartment_1797220960796.jpg"
                        alt="Option 1: 1 Bedroom Apartment Floor Plan showing Bedroom, Living Room, Kitchen, Bathroom"
                        referrerPolicy="no-referrer"
                        onError={() => setPlan1ImgOk(false)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <p className="text-slate-600 font-bold p-6">
                        1 Bedroom Apartment Floor Plan
                      </p>
                    )}
                  </div>
                  <div className="p-6 space-y-3">
                    <p className="text-lg font-extrabold text-orange-600">
                      For singles &amp; young couples
                    </p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800">
                      Rooms included: Bedroom, Living Room, Kitchen, Bathroom
                    </p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => selectOptionAndScroll("1 Bedroom Apartment")}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-base font-extrabold cursor-pointer"
                  >
                    Apply for 1 Bedroom Apartment
                  </button>
                </div>
              </div>

              {/* OPTION 2 */}
              <div className="border-2 border-orange-600 rounded-2xl overflow-hidden bg-white flex flex-col justify-between">
                <div>
                  <div className="bg-orange-600 text-white px-6 py-4 flex items-center justify-between gap-2">
                    <h3 className="text-xl sm:text-2xl font-extrabold">
                      OPTION 2: 2 Bedroom House
                    </h3>
                    <span className="text-xs sm:text-sm font-bold text-amber-200">Floor Plan</span>
                  </div>
                  <div className="aspect-[4/3] bg-slate-100 border-b border-slate-200 flex items-center justify-center overflow-hidden">
                    {plan2ImgOk ? (
                      <img
                        src="/src/assets/images/floorplan_2bed_house_1797220960851.jpg"
                        alt="Option 2: 2 Bedroom House Floor Plan showing 2 Bedrooms, Living Room, Kitchen, Bathroom, Verandah"
                        referrerPolicy="no-referrer"
                        onError={() => setPlan2ImgOk(false)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <p className="text-slate-600 font-bold p-6">2 Bedroom House Floor Plan</p>
                    )}
                  </div>
                  <div className="p-6 space-y-3">
                    <p className="text-lg font-extrabold text-blue-900">For families</p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800">
                      Rooms included: 2 Bedrooms, Living Room, Kitchen, Bathroom, Verandah
                    </p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => selectOptionAndScroll("2 Bedroom House")}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-base font-extrabold cursor-pointer"
                  >
                    Apply for 2 Bedroom House
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: HOW IT WORKS */}
        <section
          id="how-it-works"
          className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-blue-950 text-white"
        >
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white">How It Works</h2>
              <p className="text-base sm:text-lg text-blue-200">
                4 easy steps from WhatsApp check to moving into your house.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: "Step 1",
                  title: "WhatsApp Us on 0244905505",
                  text: "Send Name, Age, Employer, Salary.",
                },
                {
                  step: "Step 2",
                  title: "We Qualify You",
                  text: "Oskayi Agent checks in 2 minutes.",
                },
                {
                  step: "Step 3",
                  title: "Bank Approval",
                  text: "We take you to our bankers. Subject to our bankers approval.",
                },
                {
                  step: "Step 4",
                  title: "We Build For You",
                  text: "We build your house / apartment for you within 3 to 6 months.",
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="bg-blue-900 border border-blue-700 rounded-2xl p-6 space-y-2"
                >
                  <p className="text-sm font-extrabold font-mono-data text-amber-400">{s.step}</p>
                  <h3 className="text-xl font-extrabold text-white">{s.title}</h3>
                  <p className="text-base text-blue-100 leading-relaxed">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: NOTE BOX (YELLOW, BOLD) */}
        <section className="py-8 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-5xl mx-auto bg-yellow-300 border-2 border-amber-500 rounded-2xl p-6 sm:p-8 text-center">
            <p className="text-lg sm:text-2xl font-extrabold text-slate-950 leading-snug">
              YOU DON&apos;T PAY ANY MONEY TO US OR TO ANYONE TO APPLY. DO NOT PAY ANY AGENT. SUBJECT
              TO OUR BANKERS APPROVAL. WE BUILD YOUR HOUSE / APARTMENT FOR YOU WITHIN 3 TO 6
              MONTHS.
            </p>
          </div>
        </section>

        {/* SECTION 7: WHO CAN APPLY? */}
        <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-slate-50 border-y border-slate-200">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-blue-950">Who Can Apply?</h2>
              <p className="text-base sm:text-lg text-slate-600">
                Simple checklist for all salaried and government workers in Ghana.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                "Salary GHS 2,000 minimum",
                "Age 21 to 40",
                "6 months payslips + Ghana Card",
                "Employer willing to sign",
              ].map((item) => (
                <div
                  key={item}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-3"
                >
                  <CheckCircle2 className="w-6 h-6 text-orange-600 shrink-0" />
                  <span className="text-lg font-extrabold text-slate-900">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 8: APPLY FORM -> GOOGLE SHEET: OSKAYI CLIENTS */}
        <section id="apply" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-3xl mx-auto bg-white border-2 border-blue-900 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2 border-b border-slate-200 pb-4">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-blue-950">
                Apply Now — Check If You Qualify
              </h2>
              <p className="text-base text-slate-600">
                Free application. Data goes directly to Google Sheet: <strong>Oskayi Clients</strong>.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fullName" className="block text-base font-bold text-slate-900 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Kwame Boateng"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label htmlFor="phoneWhatsapp" className="block text-base font-bold text-slate-900 mb-1.5">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="phoneWhatsapp"
                    type="tel"
                    required
                    value={phoneWhatsapp}
                    onChange={(e) => setPhoneWhatsapp(e.target.value)}
                    placeholder="e.g. 0244123456"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-mono-data text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="age" className="block text-base font-bold text-slate-900 mb-1.5">
                    Age (21 to 40)
                  </label>
                  <input
                    id="age"
                    type="number"
                    min={18}
                    max={80}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="28"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-mono-data text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label htmlFor="employer" className="block text-base font-bold text-slate-900 mb-1.5">
                    Employer
                  </label>
                  <input
                    id="employer"
                    type="text"
                    required
                    value={employer}
                    onChange={(e) => setEmployer(e.target.value)}
                    placeholder="e.g. Ghana Education Service"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label htmlFor="netSalary" className="block text-base font-bold text-slate-900 mb-1.5">
                    Net Salary (GHS)
                  </label>
                  <input
                    id="netSalary"
                    type="number"
                    min={100}
                    required
                    value={netSalaryGhs}
                    onChange={(e) => setNetSalaryGhs(e.target.value)}
                    placeholder="2500"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-mono-data text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="monthlyLoan" className="block text-base font-bold text-slate-900 mb-1.5">
                    Monthly Loan Payment (GHS, 0 if none)
                  </label>
                  <input
                    id="monthlyLoan"
                    type="number"
                    min={0}
                    value={monthlyLoanGhs}
                    onChange={(e) => setMonthlyLoanGhs(e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-mono-data text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <span className="block text-base font-bold text-slate-900 mb-1.5">
                    Will your employer sign for you?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "YES", val: true },
                      { label: "NO", val: false },
                    ].map((choice) => (
                      <button
                        key={choice.label}
                        type="button"
                        onClick={() => setEmployerWillSign(choice.val)}
                        className={`min-h-[48px] px-4 py-2.5 rounded-xl border-2 text-base font-extrabold cursor-pointer ${
                          employerWillSign === choice.val
                            ? "bg-blue-900 border-blue-900 text-white"
                            : "bg-slate-50 border-slate-300 text-slate-900"
                        }`}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Option Selector */}
              <div className="space-y-2">
                <span className="block text-base font-bold text-slate-900">House Option</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(["1 Bedroom Apartment", "2 Bedroom House"] as HouseOption[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setOption(opt)}
                      className={`min-h-[48px] px-4 py-3 rounded-xl border-2 text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer transition ${
                        option === opt
                          ? "bg-blue-900 border-blue-900 text-white"
                          : "bg-slate-50 border-slate-300 text-slate-900 hover:border-blue-900"
                      }`}
                    >
                      {opt === "1 Bedroom Apartment" ? (
                        <Home className="w-4 h-4 shrink-0" />
                      ) : (
                        <Users className="w-4 h-4 shrink-0" />
                      )}
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* File Uploads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-300 space-y-2">
                  <label htmlFor="ghanaCard" className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Upload className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>Upload Ghana Card</span>
                  </label>
                  <input
                    id="ghanaCard"
                    type="file"
                    accept="image/*,.pdf"
                    required
                    onChange={(e) => setGhanaCardFile(e.target.files?.[0] || null)}
                    className="w-full text-sm text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-blue-900 file:text-white file:font-bold cursor-pointer"
                  />
                  {ghanaCardFile && (
                    <p className="text-xs text-slate-600 truncate">{ghanaCardFile.name}</p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-300 space-y-2">
                  <label htmlFor="payslips" className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Upload className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>Upload Payslips (6 months)</span>
                  </label>
                  <input
                    id="payslips"
                    type="file"
                    accept="image/*,.pdf"
                    multiple
                    required
                    onChange={(e) => setPayslipFiles(Array.from(e.target.files || []))}
                    className="w-full text-sm text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-blue-900 file:text-white file:font-bold cursor-pointer"
                  />
                  {payslipFiles.length > 0 && (
                    <p className="text-xs text-slate-600">
                      {payslipFiles.length} file(s) selected
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-lg font-extrabold cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Checking Your Details..." : "SUBMIT - Check If I Qualify"}
              </button>
            </form>

            {formError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-base text-red-900 font-semibold flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {submitResult && (
              <div
                className={`p-5 rounded-xl border-2 space-y-3 ${
                  submitResult.qualified
                    ? "bg-emerald-50 border-emerald-600 text-emerald-950"
                    : "bg-amber-50 border-amber-500 text-amber-950"
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 shrink-0" />
                  <h3 className="text-xl font-extrabold">
                    {submitResult.qualified
                      ? `Thank you ${submitResult.fullName}! Client Number ${submitResult.clientNumber} (Batch: ${submitResult.clientNumber} / 12)`
                      : `Thank You ${submitResult.fullName} — Needs Review`}
                  </h3>
                </div>
                {submitResult.qualified ? (
                  <p className="text-base font-medium leading-relaxed">
                    {submitResult.qualificationMessage}
                  </p>
                ) : (
                  <ul className="space-y-1 text-base font-medium">
                    {submitResult.qualificationReasons.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                )}
                <p className="text-xs font-mono-data text-slate-700">
                  Reference: {submitResult.id} · Sheet: Oskayi Clients ({submitResult.googleSheetStatus})
                </p>
                <a
                  href={whatsappSubmittedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-extrabold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Result to WhatsApp 0244905505</span>
                </a>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* SECTION 10: FOOTER + MAINTAINED COMPANY KYC CREDENTIALS */}
      <footer id="contact" className="bg-blue-950 text-white py-10 px-4 sm:px-6 lg:px-8 border-t border-blue-900 pb-24 sm:pb-12">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-blue-800 pb-6">
            <div className="space-y-2">
              <p className="text-xl font-extrabold text-amber-400">
                Oskayi Consult - We Build For Workers - National Affordable Housing Program
              </p>
              <p className="text-base text-blue-100">
                Age 21-40, Payslip + Ghana Card. Subject to our bankers approval.
              </p>
            </div>

            <div className="space-y-1.5 text-base text-blue-100 md:text-right">
              <p>
                <strong>Call / WhatsApp:</strong>{" "}
                <a href="tel:+233244905505" className="text-amber-300 font-bold hover:underline">
                  0244905505
                </a>
              </p>
              <p>
                <strong>Website:</strong> Oskayi.com
              </p>
              <p>
                <strong>Location:</strong> Accra, Ghana
              </p>
            </div>
          </div>

          {/* Maintained Company KYC Credentials */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-blue-200 text-center sm:text-left">
            <span className="font-semibold text-white">
              Oskayi Consult, BN248851025, TIN P0000590118, Act 151, McCarthy Hill, Accra, Ghana
            </span>
            <span className="font-mono-data">info@oskayi.com · +233 24 490 5505</span>
          </div>
        </div>
      </footer>

      {/* FLOATING WHATSAPP BUTTON ON EVERY PAGE */}
      <a
        href={whatsappQuickUrl}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-40 min-h-[42px] px-2.5 sm:px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[11px] sm:text-sm font-extrabold shadow-lg inline-flex items-center gap-1.5 whitespace-nowrap"
      >
        <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span>Chat on WhatsApp 0244905505</span>
      </a>

      {/* SECTION 9: CHAT WIDGET BOTTOM RIGHT */}
      <ChatWidget />
    </div>
  );
}
