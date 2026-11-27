import { useEffect, useState } from "react";
import { RefreshCw, Search, ShieldCheck } from "lucide-react";
import { OpenWorldSection, type PlatformState } from "./components/OpenWorldSection";

export default function App() {
  const [state, setState] = useState<PlatformState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadState = async () => {
    const res = await fetch("/api/platform/state");
    if (res.ok) {
      setState(await res.json());
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/platform/refresh", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.state) setState(data.state);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadState().catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Header: Oskayi Open World | Search | Balance (from Paystack) | Verified Badge */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 border-b border-slate-200 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="text-base sm:text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            Oskayi Open World
          </a>

          {/* Live Search Input */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 15 departments & services..."
              aria-label="Search departments and services"
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0 text-xs font-mono-data">
            <div className="hidden md:block px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-500 mr-1.5">Paystack Balance:</span>
              <strong className={state?.paystack.connected ? "text-emerald-700" : "text-amber-700"}>
                {state ? state.paystack.balanceDisplay : "Not Connected"}
              </strong>
            </div>

            <div className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white inline-flex items-center gap-1.5">
              <ShieldCheck
                className={`w-4 h-4 ${
                  state?.paystack.readyForLive
                    ? "text-emerald-700"
                    : state?.paystack.connected
                    ? "text-sky-700"
                    : "text-slate-400"
                }`}
              />
              <span className="font-bold text-slate-900">
                {state?.paystack.readyForLive
                  ? "Ready for LIVE"
                  : state?.paystack.connected
                  ? "Paystack TEST"
                  : "Not Connected"}
              </span>
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="px-3.5 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-white font-sans font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{refreshing ? "Syncing..." : "Refresh Live"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1">
        {state ? (
          <OpenWorldSection
            state={state}
            searchQuery={searchQuery}
            onStateUpdate={setState}
          />
        ) : (
          <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
            Loading Oskayi Open World live Paystack &amp; Open API telemetry...
          </div>
        )}
      </main>

      {/* Mandatory KYC Footer on Every Page */}
      <footer className="bg-white border-t border-slate-200 py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 text-center sm:text-left">
          <span className="font-semibold text-slate-900">
            Oskayi Consult, BN248851025, TIN P0000590118, Act 151, McCarthy Hill, Accra, Ghana
          </span>
          <span className="font-mono-data">info@oskayi.com · +233 24 490 5505</span>
        </div>
      </footer>
    </div>
  );
}
