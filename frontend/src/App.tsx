import { useState, useEffect, useRef } from 'react';
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, CartesianGrid, LineChart, Line, Legend
} from 'recharts';
import SplashScreen from './SplashScreen';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const CURRENCIES = [
  { code: 'USD', symbol: '$', rate: 1.0 },
  { code: 'INR', symbol: '₹', rate: 84.0 },
  { code: 'EUR', symbol: '€', rate: 0.92 },
  { code: 'GBP', symbol: '£', rate: 0.79 },
  { code: 'AED', symbol: 'د.إ', rate: 3.67 },
  { code: 'CAD', symbol: 'C$', rate: 1.35 },
  { code: 'AUD', symbol: 'A$', rate: 1.52 },
  { code: 'SGD', symbol: 'S$', rate: 1.35 },
  { code: 'JPY', symbol: '¥', rate: 150.5 },
];

const mapCibilToGrade = (score: number) => {
  if (score >= 780) return 'A';
  if (score >= 720) return 'B';
  if (score >= 680) return 'C';
  if (score >= 620) return 'D';
  if (score >= 550) return 'E';
  if (score >= 450) return 'F';
  return 'G';
};

// Canvas-based Antigravity Orange Particles (Responsive Count + Fixed Viewport)
const OrangeParticles = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const particles: any[] = [];
    const particleCount = width < 768 ? 100 : 250;

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.5 + 0.5,
        dx: (Math.random() - 0.5) * 0.5,
        dy: Math.random() * -1 - 0.3,
        opacity: Math.random() * 0.7 + 0.1
      });
    }

    let animationFrameId: number;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(249, 115, 22, ${p.opacity})`;
        ctx.fill();

        p.x += p.dx;
        p.y += p.dy;

        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
      });
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />;
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<'desk' | 'governance' | 'stress'>('desk');
  const [activeCurrency, setActiveCurrency] = useState('USD');
  const [personas, setPersonas] = useState<any[]>([]);
  const [activePersonaId, setActivePersonaId] = useState('prime');
  const [loading, setLoading] = useState(false);
  const [animateKey, setAnimateKey] = useState(0);
  const [mobileParamsOpen, setMobileParamsOpen] = useState(true);

  const [form, setForm] = useState({
    person_age: 34,
    person_income: 115000,
    person_home_ownership: 'MORTGAGE',
    person_emp_length: 9,
    loan_intent: 'HOMEIMPROVEMENT',
    cibil_score: 750,
    employment_type: 'SALARIED',
    employer_name: 'Microsoft',
    loan_amnt: 12000,
    loan_int_rate: 7.9,
    tenure_months: 36,
    cb_person_default_on_file: 'N',
    cb_person_cred_hist_length: 11,
  });

  const [prediction, setPrediction] = useState<any>(null);
  const [governance, setGovernance] = useState<any>(null);
  const [rateShock, setRateShock] = useState<number>(2.5);
  const [incomeShock, setIncomeShock] = useState<number>(15);
  const [stressResults, setStressResults] = useState<any[]>([]);

  const currentRate = CURRENCIES.find(c => c.code === activeCurrency)?.rate || 1.0;
  const currentSymbol = CURRENCIES.find(c => c.code === activeCurrency)?.symbol || '$';

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: activeCurrency, maximumFractionDigits: 0 }).format(val);

  useEffect(() => {
    fetch(`${API_BASE}/api/personas`).then(res => res.json()).then(data => {
      setPersonas(data);
      if (data.length > 0) handleSelectPersona(data[0], 1.0);
    }).catch(() => runPrediction(form, 1.0));

    fetch(`${API_BASE}/api/leaderboard`).then(res => res.json()).then(setGovernance).catch(console.error);
  }, []);

  useEffect(() => { setAnimateKey(prev => prev + 1); }, [activeTab]);

  const runPrediction = async (payload: any, rateOverride?: number) => {
    setLoading(true);
    try {
      const rate = rateOverride || currentRate;
      const usdIncome = payload.person_income / rate;
      const usdLoan = payload.loan_amnt / rate;
      const backendGrade = mapCibilToGrade(payload.cibil_score);

      const backendPayload = {
        ...payload,
        loan_grade: backendGrade,
        person_income: usdIncome,
        loan_amnt: usdLoan,
        loan_percent_income: Number((usdLoan / Math.max(usdIncome, 1000)).toFixed(4))
      };

      delete backendPayload.cibil_score;
      delete backendPayload.employment_type;
      delete backendPayload.employer_name;

      const res = await fetch(`${API_BASE}/api/predict-risk`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backendPayload),
      });
      if (res.ok) setPrediction(await res.json());
    } finally {
      setLoading(false);
    }
  };

  const runStressSimulation = async () => {
    if (!personas.length) return;
    setLoading(true);
    const rows = [];
    for (const p of personas) {
      const baseRes = await fetch(`${API_BASE}/api/predict-risk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p.data) }).then(r => r.json());
      const stressRes = await fetch(`${API_BASE}/api/predict-risk`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...p.data, person_income: Math.round(p.data.person_income * (1 - incomeShock / 100)), loan_int_rate: Number((p.data.loan_int_rate + rateShock).toFixed(2)) })
      }).then(r => r.json());

      rows.push({
        name: p.name,
        basePD: Number((baseRes.probability_of_default * 100).toFixed(2)),
        stressedPD: Number((stressRes.probability_of_default * 100).toFixed(2)),
        baseEL: baseRes.expected_loss, stressedEL: stressRes.expected_loss,
        baseDecision: baseRes.decision, stressedDecision: stressRes.decision,
      });
    }
    setStressResults(rows);
    setLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'stress' && personas.length > 0) {
      const delayDebounceFn = setTimeout(() => { runStressSimulation(); }, 500);
      return () => clearTimeout(delayDebounceFn);
    }
  }, [activeTab, rateShock, incomeShock, personas]);

  const handleSelectPersona = (p: any, forcedRate?: number) => {
    setActivePersonaId(p.id);
    const rate = forcedRate || currentRate;
    let dummyCibil = 750;
    if (p.data.loan_grade === 'A') dummyCibil = 790;
    if (p.data.loan_grade === 'B') dummyCibil = 730;
    if (p.data.loan_grade === 'C') dummyCibil = 690;
    if (p.data.loan_grade === 'D') dummyCibil = 650;

    const localForm = {
      ...form,
      ...p.data,
      cibil_score: dummyCibil,
      person_income: Math.round(p.data.person_income * rate),
      loan_amnt: Math.round(p.data.loan_amnt * rate)
    };
    setForm(localForm);
    runPrediction(localForm, rate);
  };

  const handleFieldChange = (field: string, value: any) => {
    const next = { ...form, [field]: value };
    setForm(next);
    runPrediction(next);
  };

  const handleCurrencyChange = (newCode: string) => {
    const oldRate = currentRate;
    const newRate = CURRENCIES.find(c => c.code === newCode)?.rate || 1.0;
    const conversion = newRate / oldRate;

    setActiveCurrency(newCode);
    const updatedForm = {
      ...form,
      person_income: Math.round(form.person_income * conversion),
      loan_amnt: Math.round(form.loan_amnt * conversion)
    };
    setForm(updatedForm);
    runPrediction(updatedForm, newRate);
  };

  const getDecisionBadge = (decision: string) => {
    if (decision === 'AUTO_APPROVE') return <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-md text-[11px] uppercase font-bold tracking-widest shadow-[0_0_15px_rgba(16,185,129,0.3)]">Auto Approve</span>;
    if (decision === 'MANUAL_REVIEW') return <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-md text-[11px] uppercase font-bold tracking-widest shadow-[0_0_15px_rgba(245,158,11,0.3)]">Manual Review</span>;
    return <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 px-3 py-1 rounded-md text-[11px] uppercase font-bold tracking-widest shadow-[0_0_15px_rgba(225,29,72,0.3)]">Auto Reject</span>;
  };

  const InteractiveInput = ({ label, value, onChange, type = "number", suffix, extraInfo, step }: any) => (
    <div className="group relative bg-[#111] border border-[#333] hover:border-orange-500/50 rounded-xl transition-all duration-300 overflow-hidden focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500/50 focus-within:shadow-[0_0_20px_rgba(249,115,22,0.15)] hover:-translate-y-0.5 z-10">
      <div className="absolute top-2 left-3 text-[10px] font-bold text-[#999] uppercase tracking-widest group-hover:text-orange-400 transition-colors flex items-center justify-between w-[88%]">
        <span className="truncate">{label}</span>
        {extraInfo && <span className="text-emerald-400 shrink-0 ml-1">{extraInfo}</span>}
      </div>
      <div className="flex items-center h-14 pt-4 px-3">
        <input type={type} step={step} value={value} onChange={onChange} className="w-full bg-transparent border-none text-white text-[16px] sm:text-[15px] font-semibold focus:ring-0 outline-none no-spin-button" />
        {suffix && <span className="text-[#888] text-xs font-bold ml-2">{suffix}</span>}
      </div>
    </div>
  );

  const InteractiveSelect = ({ label, value, options, onChange }: any) => (
    <div className="group relative bg-[#111] border border-[#333] hover:border-orange-500/50 rounded-xl transition-all duration-300 overflow-hidden focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500/50 focus-within:shadow-[0_0_20px_rgba(249,115,22,0.15)] hover:-translate-y-0.5 z-10">
      <div className="absolute top-2 left-3 text-[10px] font-bold text-[#999] uppercase tracking-widest group-hover:text-orange-400 transition-colors">{label}</div>
      <select value={value} onChange={onChange} className="w-full h-14 pt-4 px-3 bg-transparent border-none text-white text-[16px] sm:text-[15px] font-semibold appearance-none outline-none cursor-pointer">
        {options.map((opt: any) => <option key={opt.value} value={opt.value} className="bg-[#111]">{opt.label}</option>)}
      </select>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen bg-[#050505] text-[#ededed] font-sans selection:bg-orange-500/30 overflow-x-hidden lg:overflow-hidden flex flex-col relative">

      {/* Initial Branded Splash Screen (Desktop & Mobile) */}
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      <OrangeParticles />

      {/* Responsive Navbar */}
      <nav className="border-b border-[#222] bg-black/70 backdrop-blur-xl sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8 lg:py-0 lg:h-16">
        <div className="order-1 flex items-center gap-2.5 group cursor-pointer">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-amber-400 flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.4)] group-hover:shadow-[0_0_30px_rgba(249,115,22,0.8)] transition-all duration-500">
            <div className="w-3.5 h-3.5 bg-white rounded-full group-hover:scale-110 transition-transform duration-500"></div>
          </div>
          <span className="font-extrabold tracking-tight text-[15px] sm:text-[16px] text-white">CredRisk AI</span>
        </div>

        <div className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-between lg:justify-start gap-1 sm:gap-2 bg-[#0a0a0a] p-1 rounded-xl border border-[#333]">
          {[
            { id: 'desk', label: 'Underwriting' },
            { id: 'governance', label: 'Governance' },
            { id: 'stress', label: 'Stress Test' }
          ].map(t => (
            <button
              key={t.id} onClick={() => setActiveTab(t.id as any)}
              className={`flex-1 lg:flex-none px-3 sm:px-6 py-2 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition-all duration-300 relative ${activeTab === t.id ? 'text-white' : 'text-[#888] hover:text-white'}`}
            >
              {activeTab === t.id && (
                <div className="absolute inset-0 bg-gradient-to-r from-orange-600 to-amber-500 rounded-lg -z-10 animate-[fadeIn_0.3s_ease-out]"></div>
              )}
              {t.label}
            </button>
          ))}
        </div>

        <div className="order-2 lg:order-3 flex items-center gap-2">
          <div className="flex items-center gap-2 bg-orange-500/10 border border-orange-500/40 rounded-lg px-3 py-1.5 lg:px-4 lg:py-2 hover:border-orange-500 hover:bg-orange-500/20 transition-all cursor-pointer shadow-[0_0_15px_rgba(249,115,22,0.15)] group relative z-50">
            <span className="hidden sm:inline text-[11px] font-bold text-orange-500/80 uppercase tracking-widest group-hover:text-orange-400 transition-colors">Base FX</span>
            <select value={activeCurrency} onChange={(e) => handleCurrencyChange(e.target.value)} className="bg-transparent text-[13px] font-bold text-orange-400 outline-none cursor-pointer appearance-none group-hover:text-orange-300 transition-colors">
              {CURRENCIES.map(c => <option key={c.code} value={c.code} className="bg-[#111] text-white">{c.code} ({c.symbol})</option>)}
            </select>
          </div>
        </div>
      </nav>

      {/* Main Workspace: Stacks vertically on mobile, side-by-side on desktop */}
      <div className="flex flex-col lg:flex-row flex-1 lg:h-[calc(100vh-4rem)] lg:overflow-hidden">

        <aside className="w-full lg:w-[420px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#222] bg-[#050505]/80 backdrop-blur-md flex flex-col lg:h-full lg:overflow-y-auto relative z-20 shadow-[0_10px_30px_rgba(0,0,0,0.5)] lg:shadow-[10px_0_30px_rgba(0,0,0,0.5)]">
          <div className="p-4 sm:p-6 space-y-6 lg:space-y-8" key={`sidebar-${animateKey}`}>

            <div className="flex justify-between items-center animate-[slideInRight_0.4s_ease-out]">
              <div className="flex items-center gap-3">
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {activeTab === 'desk' && 'Live Parameters'}
                  {activeTab === 'governance' && 'Model Controls'}
                  {activeTab === 'stress' && 'Macro Simulator'}
                </h2>
                {loading && <div className="w-3 h-3 rounded-full bg-orange-400 animate-pulse shadow-[0_0_15px_rgba(249,115,22,0.8)]"></div>}
              </div>

              {/* Mobile-only collapse toggle */}
              <button
                onClick={() => setMobileParamsOpen(prev => !prev)}
                className="lg:hidden px-3 py-1.5 rounded-lg bg-[#111] border border-[#333] text-xs font-bold text-orange-400"
              >
                {mobileParamsOpen ? 'Hide' : 'Edit'}
              </button>
            </div>

            <div className={`${mobileParamsOpen ? 'block' : 'hidden'} lg:block`}>
              {activeTab === 'desk' && (
                <div className="space-y-6 animate-[slideInRight_0.5s_ease-out]">
                  <div className="space-y-3">
                    <h3 className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Inject Scenario</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 relative z-10">
                      {personas.map(p => (
                        <button
                          key={p.id} onClick={() => handleSelectPersona(p)}
                          className={`px-3.5 py-3 rounded-lg text-[12px] font-bold text-left transition-all duration-300 flex items-center justify-between gap-2 group ${activePersonaId === p.id ? 'bg-orange-500/20 border border-orange-500/70 text-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.2)]' : 'bg-[#111] border border-[#333] text-[#aaa] hover:bg-[#1a1a1a] hover:border-[#555]'}`}
                        >
                          <span>{p.name}</span>
                          <svg className={`w-4 h-4 shrink-0 transition-transform ${activePersonaId === p.id ? 'opacity-100 rotate-0 text-orange-400' : 'opacity-0 -rotate-90 group-hover:opacity-50'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#444] to-transparent"></div>

                  <div className="grid grid-cols-2 gap-3 relative z-10">
                    <div className="col-span-2"><InteractiveInput label={`Requested Principal (${currentSymbol})`} value={form.loan_amnt} onChange={(e: any) => handleFieldChange('loan_amnt', Number(e.target.value))} /></div>
                    <InteractiveInput label="Income" value={form.person_income} onChange={(e: any) => handleFieldChange('person_income', Number(e.target.value))} />
                    <InteractiveInput label="CIBIL Score" value={form.cibil_score} extraInfo={`Grade ${mapCibilToGrade(form.cibil_score)}`} onChange={(e: any) => handleFieldChange('cibil_score', Number(e.target.value))} />

                    <InteractiveInput label="ROI Rate" step="0.1" value={form.loan_int_rate} suffix="%" onChange={(e: any) => handleFieldChange('loan_int_rate', Number(e.target.value))} />
                    <InteractiveInput label="Tenure" value={form.tenure_months} suffix="Mo" onChange={(e: any) => handleFieldChange('tenure_months', Number(e.target.value))} />

                    <div className="col-span-2">
                      <InteractiveSelect label="Employment Profile" value={form.employment_type} options={[
                        { value: 'SALARIED', label: 'Salaried Professional' },
                        { value: 'SEP', label: 'Self-Employed Professional (SEP)' },
                        { value: 'SENP', label: 'Self-Employed Non-Pro (SENP)' }
                      ]} onChange={(e: any) => handleFieldChange('employment_type', e.target.value)} />
                    </div>

                    {form.employment_type === 'SALARIED' && (
                      <div className="col-span-2 animate-[fadeIn_0.3s_ease-out]">
                        <InteractiveSelect label="Employer Name" value={form.employer_name} options={[
                          { value: 'Microsoft', label: 'Microsoft' },
                          { value: 'Google', label: 'Google (Alphabet)' },
                          { value: 'Apple', label: 'Apple' },
                          { value: 'Amazon', label: 'Amazon' },
                          { value: 'Meta', label: 'Meta (Facebook)' },
                          { value: 'JP Morgan', label: 'JP Morgan Chase' },
                          { value: 'Goldman Sachs', label: 'Goldman Sachs' },
                          { value: 'Morgan Stanley', label: 'Morgan Stanley' },
                          { value: 'ICICI Bank', label: 'ICICI Bank' },
                          { value: 'HDFC Bank', label: 'HDFC Bank' },
                          { value: 'SBI', label: 'State Bank of India (SBI)' },
                          { value: 'TCS', label: 'Tata Consultancy Services (TCS)' },
                          { value: 'Infosys', label: 'Infosys' },
                          { value: 'Reliance', label: 'Reliance Industries' },
                          { value: 'L&T', label: 'Larsen & Toubro' },
                          { value: 'Government', label: 'Government / PSU' },
                          { value: 'Other', label: 'Other Private Sector' }
                        ]} onChange={(e: any) => handleFieldChange('employer_name', e.target.value)} />
                      </div>
                    )}

                    <InteractiveInput label="Age" value={form.person_age} suffix="Yrs" onChange={(e: any) => handleFieldChange('person_age', Number(e.target.value))} />
                    <InteractiveInput label="Emp Length" value={form.person_emp_length} suffix="Yrs" onChange={(e: any) => handleFieldChange('person_emp_length', Number(e.target.value))} />

                    <div className="col-span-2">
                      <InteractiveSelect label="Housing" value={form.person_home_ownership} options={[{ value: 'MORTGAGE', label: 'Mortgage' }, { value: 'OWN', label: 'Own Outright' }, { value: 'RENT', label: 'Renting' }, { value: 'OTHER', label: 'Other' }]} onChange={(e: any) => handleFieldChange('person_home_ownership', e.target.value)} />
                    </div>

                    <InteractiveSelect label="Prior Default" value={form.cb_person_default_on_file} options={[{ value: 'N', label: 'Clean' }, { value: 'Y', label: 'Yes' }]} onChange={(e: any) => handleFieldChange('cb_person_default_on_file', e.target.value)} />
                    <InteractiveInput label="Hist Length" value={form.cb_person_cred_hist_length} suffix="Yrs" onChange={(e: any) => handleFieldChange('cb_person_cred_hist_length', Number(e.target.value))} />
                  </div>
                </div>
              )}

              {activeTab === 'stress' && (
                <div className="space-y-6 animate-[slideInRight_0.5s_ease-out] relative z-10">
                  <div className="bg-[#111] border border-[#333] p-5 sm:p-6 rounded-2xl relative overflow-hidden group hover:border-rose-500/50 transition-colors">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-rose-500/10 rounded-full blur-2xl group-hover:bg-rose-500/20 transition-colors"></div>
                    <div className="flex justify-between items-baseline mb-5">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-[#aaa]">Rate Shock</span>
                      <span className="font-black text-rose-400 text-2xl">+{rateShock}%</span>
                    </div>
                    <input type="range" min={0} max={6} step={0.5} value={rateShock} onChange={(e) => setRateShock(Number(e.target.value))} className="w-full accent-rose-500 h-1.5 bg-[#333] rounded-full appearance-none cursor-pointer" />
                  </div>

                  <div className="bg-[#111] border border-[#333] p-5 sm:p-6 rounded-2xl relative overflow-hidden group hover:border-amber-500/50 transition-colors">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-colors"></div>
                    <div className="flex justify-between items-baseline mb-5">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-[#aaa]">Income Shock</span>
                      <span className="font-black text-amber-400 text-2xl">-{incomeShock}%</span>
                    </div>
                    <input type="range" min={0} max={35} step={5} value={incomeShock} onChange={(e) => setIncomeShock(Number(e.target.value))} className="w-full accent-amber-500 h-1.5 bg-[#333] rounded-full appearance-none cursor-pointer" />
                  </div>
                </div>
              )}

              {activeTab === 'governance' && (
                <div className="space-y-6 animate-[slideInRight_0.5s_ease-out] relative z-10">
                  <div className="p-5 bg-orange-500/10 border border-orange-500/40 rounded-xl">
                    <h3 className="text-orange-400 text-[11px] font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse"></span>
                      Live Champion Model
                    </h3>
                    <p className="text-[14px] text-orange-100 font-medium leading-relaxed">The Stacked Ensemble is currently routing all production traffic. Shadow models are running parallel inference for drift monitoring.</p>
                  </div>
                </div>
              )}
            </div>

          </div>
        </aside>

        <main className="flex-1 lg:overflow-y-auto relative p-4 sm:p-6 lg:p-12 z-10" key={`main-${animateKey}`}>

          {activeTab === 'desk' && prediction && (
            <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 animate-[fadeInUp_0.6s_ease-out]">

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
                <div className="lg:col-span-2 bg-gradient-to-br from-[#151515] to-[#0a0a0a] border border-[#333] rounded-2xl sm:rounded-[2rem] p-5 sm:p-8 flex flex-col justify-between relative overflow-hidden group hover:border-[#555] transition-all duration-500 shadow-xl hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.7)]">
                  <div>
                    <h2 className="text-[#888] text-[11px] font-bold uppercase tracking-widest mb-4 sm:mb-6">Execution Engine</h2>
                    <div className="flex flex-wrap items-end gap-5 sm:gap-8">
                      <div>
                        <div className="mb-3">{getDecisionBadge(prediction.decision)}</div>
                        <div className="text-4xl sm:text-6xl font-light tracking-tighter text-white mt-3 sm:mt-4">{formatCurrency(prediction.ead * currentRate)}</div>
                        <div className="text-[10px] sm:text-[11px] text-[#888] uppercase tracking-widest mt-2">Exposure at Default</div>
                      </div>
                      <div className="h-16 sm:h-20 w-[1px] bg-[#444] hidden sm:block"></div>
                      <div>
                        <div className="text-3xl sm:text-5xl font-light tracking-tighter text-orange-400">{prediction.recommended_apr}%</div>
                        <div className="text-[10px] sm:text-[11px] text-[#888] uppercase tracking-widest mt-2">Priced APR</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-[#333]">
                    <p className="text-[13.5px] sm:text-[14.5px] text-[#ccc] font-medium leading-relaxed max-w-2xl">{prediction.underwriting_memo}</p>
                  </div>
                </div>

                <div className="bg-[#111] border border-[#333] rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 flex flex-col justify-center items-center text-center relative overflow-hidden group hover:border-orange-500/60 transition-all duration-500 hover:-translate-y-1 shadow-xl">
                  <div className="absolute inset-0 bg-gradient-to-t from-orange-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  <h2 className="text-[#888] text-[11px] font-bold uppercase tracking-widest mb-3 sm:mb-4 z-10">PDO Score</h2>
                  <div className="text-6xl sm:text-8xl font-black tracking-tighter text-white mb-3 z-10">{prediction.credit_score}</div>
                  <div className="px-5 py-1.5 rounded-full bg-[#1a1a1a] border border-[#444] text-orange-400 text-[11px] sm:text-[12px] font-bold tracking-widest uppercase z-10 group-hover:border-orange-500/40 transition-colors">
                    {prediction.risk_tier}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
                {[
                  { label: 'PD %', value: `${(prediction.probability_of_default * 100).toFixed(2)}%`, sub: 'Probability of Default', color: 'text-rose-400' },
                  { label: 'Expected Loss', value: formatCurrency(prediction.expected_loss * currentRate), sub: 'Risk Adjusted', color: 'text-white' },
                  { label: 'Monthly EMI', value: formatCurrency(prediction.monthly_emi * currentRate), sub: `FOIR: ${prediction.foir_pct}%`, color: 'text-white' },
                  { label: 'DTI Ratio', value: `${prediction.lti_pct}%`, sub: 'Debt to Income', color: 'text-white' }
                ].map((m, i) => (
                  <div key={i} className="bg-[#111] border border-[#333] rounded-2xl p-4 sm:p-6 hover:bg-[#1a1a1a] transition-colors duration-300 group shadow-lg">
                    <div className="text-[10px] text-[#888] font-bold uppercase tracking-widest mb-2 sm:mb-3 group-hover:text-[#aaa] transition-colors">{m.label}</div>
                    <div className={`text-xl sm:text-3xl font-light tracking-tight mb-1 sm:mb-2 truncate ${m.color}`}>{m.value}</div>
                    <div className="text-[11px] sm:text-[12px] text-[#777] font-semibold">{m.sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 pb-8 sm:pb-12">
                <div className="bg-[#111] border border-[#333] rounded-2xl sm:rounded-[2rem] p-5 sm:p-8 shadow-xl">
                  <h3 className="text-[#888] text-[11px] font-bold uppercase tracking-widest mb-5 sm:mb-6">Local TreeSHAP Impact</h3>
                  <div className="h-[240px] sm:h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={prediction.shap_explanations} layout="vertical" margin={{ left: 0, right: 10 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="feature" type="category" stroke="#777" fontSize={10} width={95} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: '#222' }} contentStyle={{ backgroundColor: '#111', border: '1px solid #444', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                        <Bar dataKey="shap_impact" radius={[0, 6, 6, 0]} barSize={16}>
                          {prediction.shap_explanations.map((e: any, i: number) => (
                            <Cell key={i} fill={e.shap_impact > 0 ? '#e11d48' : '#10b981'} className="hover:opacity-80 transition-opacity cursor-pointer" />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#111] border border-[#333] rounded-2xl sm:rounded-[2rem] p-5 sm:p-8 shadow-xl">
                  <h3 className="text-[#888] text-[11px] font-bold uppercase tracking-widest mb-5 sm:mb-6">Model Consensus (PD)</h3>
                  <div className="h-[240px] sm:h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { name: 'Stacked', pd: prediction.model_consensus.Champion_Stacked_Ensemble_PD * 100 },
                        { name: 'CatB', pd: prediction.model_consensus.CatBoost_Ordered_PD * 100 },
                        { name: 'LGBM', pd: prediction.model_consensus.LightGBM_Monotonic_PD * 100 },
                        { name: 'XGB', pd: prediction.model_consensus.XGBoost_Hist_PD * 100 },
                      ]}>
                        <CartesianGrid strokeDasharray="4 4" stroke="#333" vertical={false} />
                        <XAxis dataKey="name" stroke="#777" fontSize={11} axisLine={false} tickLine={false} />
                        <YAxis stroke="#777" fontSize={11} width={35} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: '#222' }} contentStyle={{ backgroundColor: '#111', border: '1px solid #444', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                        <Bar dataKey="pd" radius={[8, 8, 0, 0]} barSize={36} fill="#f97316" className="hover:opacity-80 transition-opacity cursor-pointer" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'governance' && governance && (
            <div className="max-w-5xl mx-auto space-y-6 animate-[fadeInUp_0.6s_ease-out] pb-8">
              <div className="bg-[#111] border border-[#333] rounded-2xl sm:rounded-[2rem] p-5 sm:p-10 shadow-2xl">
                <h2 className="text-xl sm:text-3xl font-light tracking-tight text-white mb-6 sm:mb-10">Model Leaderboard (Holdout Set)</h2>

                <div className="space-y-4 sm:space-y-5">
                  {Object.entries(governance.leaderboard)
                    .sort(([, a]: any, [, b]: any) => b.ROC_AUC - a.ROC_AUC)
                    .map(([name, m]: any) => (
                      <div key={name} className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl border transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl ${name.includes('Champion') ? 'bg-[#1a1a1a] border-orange-500/60 shadow-[0_0_30px_rgba(249,115,22,0.15)]' : 'bg-[#0a0a0a] border-[#333] hover:border-[#555]'}`}>
                        <div className="w-full md:w-1/4">
                          <div className="text-[14px] sm:text-[15px] font-bold text-white flex flex-wrap items-center gap-2">
                            {name.replace(/_/g, ' ')}
                            {name.includes('Champion') && <span className="bg-orange-500 text-white text-[9px] uppercase tracking-widest px-2.5 py-0.5 rounded-full">Prod</span>}
                          </div>
                        </div>

                        <div className="w-full md:w-1/4 md:px-4">
                          <div className="flex justify-between text-[11px] font-bold text-[#888] uppercase tracking-widest mb-2">
                            <span>ROC-AUC</span>
                            <span className="text-orange-400">{m.ROC_AUC}</span>
                          </div>
                          <div className="h-2 w-full bg-[#333] rounded-full overflow-hidden">
                            <div className="h-full bg-orange-400 rounded-full" style={{ width: `${m.ROC_AUC * 100}%` }}></div>
                          </div>
                        </div>

                        <div className="w-full md:w-1/4 md:px-4">
                          <div className="flex justify-between text-[11px] font-bold text-[#888] uppercase tracking-widest mb-2">
                            <span>Gini</span>
                            <span className="text-amber-400">{m.Gini_Coefficient}</span>
                          </div>
                          <div className="h-2 w-full bg-[#333] rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400 rounded-full" style={{ width: `${m.Gini_Coefficient * 100}%` }}></div>
                          </div>
                        </div>

                        <div className="w-full md:w-1/4 md:px-4 flex justify-between items-center md:block md:text-right border-t border-[#222] pt-3 md:border-t-0 md:pt-0">
                          <div className="text-[11px] font-bold text-[#888] uppercase tracking-widest md:mb-1">KS-Stat</div>
                          <div className="text-lg sm:text-xl font-light text-white">{m.KS_Statistic}</div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'stress' && stressResults.length > 0 && (
            <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 animate-[fadeInUp_0.6s_ease-out] pb-8">

              <div className="bg-[#111] border border-[#333] rounded-2xl sm:rounded-[2rem] p-5 sm:p-10 shadow-2xl">
                <h2 className="text-[#888] text-[11px] font-bold uppercase tracking-widest mb-6 sm:mb-8">Expected Loss Migration (Base vs Stress)</h2>
                <div className="h-[260px] sm:h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stressResults} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#333" vertical={false} />
                      <XAxis dataKey="name" stroke="#777" fontSize={11} axisLine={false} tickLine={false} />
                      <YAxis stroke="#777" fontSize={11} width={45} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                      <Tooltip cursor={{ stroke: '#444', strokeWidth: 1 }} contentStyle={{ backgroundColor: '#111', border: '1px solid #444', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#aaa', paddingTop: '16px' }} />
                      <Line type="monotone" name="Base Expected Loss" dataKey="baseEL" stroke="#f97316" strokeWidth={3} dot={{ r: 4, fill: '#f97316', strokeWidth: 0 }} activeDot={{ r: 7 }} />
                      <Line type="monotone" name="Stressed Expected Loss" dataKey="stressedEL" stroke="#e11d48" strokeWidth={3} dot={{ r: 4, fill: '#e11d48', strokeWidth: 0 }} activeDot={{ r: 7 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#111] border border-[#333] rounded-2xl sm:rounded-[2rem] p-5 sm:p-10 shadow-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left">
                    <thead>
                      <tr className="border-b border-[#333] text-[#888] text-[11px] font-bold uppercase tracking-widest">
                        <th className="pb-4 sm:pb-5 font-bold pr-4">Segment</th>
                        <th className="pb-4 sm:pb-5 font-bold pr-4">Base PD</th>
                        <th className="pb-4 sm:pb-5 font-bold pr-4">Stress PD</th>
                        <th className="pb-4 sm:pb-5 font-bold pr-4">Base EL</th>
                        <th className="pb-4 sm:pb-5 font-bold">Stress EL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stressResults.map((r, i) => (
                        <tr key={i} className="border-b border-[#222] hover:bg-[#1a1a1a] transition-colors group">
                          <td className="py-4 sm:py-6 pr-4 text-[13.5px] sm:text-[14.5px] font-bold text-white">{r.name}</td>
                          <td className="py-4 sm:py-6 pr-4 text-[13.5px] sm:text-[14.5px] font-semibold text-orange-400">{r.basePD}%</td>
                          <td className="py-4 sm:py-6 pr-4 text-[13.5px] sm:text-[14.5px] font-black text-rose-400 group-hover:scale-110 transition-transform origin-left">{r.stressedPD}%</td>
                          <td className="py-4 sm:py-6 pr-4 text-[13.5px] sm:text-[14.5px] font-semibold text-[#ccc]">{formatCurrency(r.baseEL * currentRate)}</td>
                          <td className="py-4 sm:py-6 text-[13.5px] sm:text-[14.5px] font-bold text-white">{formatCurrency(r.stressedEL * currentRate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <style>{`
        .no-spin-button::-webkit-outer-spin-button,
        .no-spin-button::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .no-spin-button[type=number] {
          -moz-appearance: textfield;
        }

        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #555; }

        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(-30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
