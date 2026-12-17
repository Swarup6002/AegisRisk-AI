import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

const STATUS_STEPS = [
  'Initializing Underwriting Engine...',
  'Connecting Stacked Ensemble Models...',
  'Loading TreeSHAP & Macro Simulators...',
  'Ready for Live Risk Analysis',
];

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressTimer);
          return 100;
        }
        return prev + 4;
      });
    }, 85);

    const stepTimer = setInterval(() => {
      setStepIndex((prev) => (prev < STATUS_STEPS.length - 1 ? prev + 1 : prev));
    }, 600);

    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 2400);

    const finishTimer = setTimeout(() => {
      onComplete();
    }, 2900);

    return () => {
      clearInterval(progressTimer);
      clearInterval(stepTimer);
      clearTimeout(exitTimer);
      clearTimeout(finishTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setExiting(true);
    setTimeout(onComplete, 350);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#050505] flex flex-col items-center justify-center px-6 overflow-hidden transition-all duration-500 ease-out ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Ambient Orange Glow */}
      <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-orange-500/15 blur-[110px] pointer-events-none animate-pulse" />

      {/* Skip Button */}
      <button
        onClick={handleSkip}
        className="absolute top-5 right-5 sm:top-8 sm:right-8 text-[11px] font-bold uppercase tracking-widest text-[#777] hover:text-orange-400 transition-colors px-3 py-1.5 rounded-lg border border-[#222] hover:border-orange-500/40 bg-[#0a0a0a]/80"
      >
        Skip →
      </button>

      {/* Center Brand Content */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full animate-[fadeInUp_0.5s_ease-out]">
        {/* Animated Emblem */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-2xl bg-orange-500/40 blur-xl animate-ping" style={{ animationDuration: '2.2s' }} />
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 flex items-center justify-center shadow-[0_0_50px_rgba(249,115,22,0.55)]">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-inner" />
          </div>
        </div>

        {/* App Name */}
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-2">
          CredRisk <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">AI</span>
        </h1>

        {/* App Purpose / Tagline */}
        <p className="text-sm sm:text-base text-[#aaa] font-medium leading-relaxed mb-6">
          Institutional Credit Underwriting, TreeSHAP Explainability &amp; Real-Time Macro Stress Testing
        </p>

        {/* Feature Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {['Stacked Ensemble', 'PDO Scoring', 'FX & Stress Lab'].map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-widest bg-[#111] border border-[#2a2a2a] text-orange-400/90"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="w-full max-w-xs space-y-2.5">
          <div className="h-1.5 w-full bg-[#1a1a1a] rounded-full overflow-hidden border border-[#2a2a2a]">
            <div
              className="h-full bg-gradient-to-r from-orange-600 via-orange-400 to-amber-300 rounded-full transition-all duration-100 ease-out shadow-[0_0_12px_rgba(249,115,22,0.8)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#888]">
            <span className="truncate pr-2">{STATUS_STEPS[stepIndex]}</span>
            <span className="text-orange-400 font-bold shrink-0">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Bottom Footer Tag */}
      <div className="absolute bottom-6 text-[10px] font-bold uppercase tracking-[0.2em] text-[#555]">
        AI Credit Risk Engine
      </div>
    </div>
  );
}
