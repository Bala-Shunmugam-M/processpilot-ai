import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, BrainCircuit, FlaskConical, Activity,
  X, ChevronLeft, ChevronRight, Sparkles, BookOpen
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'processpilot_tour_completed_v1';

const STEPS = [
  {
    icon: Sparkles,
    title: 'Welcome to ProcessPilot AI',
    body: (
      <>
        <p className="mb-3">
          A platform that monitors a sponge iron rotary kiln in real time, detects process drift before quality is lost, and produces explainable AI root-cause diagnoses.
        </p>
        <p className="text-muted-foreground text-sm">
          This is a 60-second tour of the six pages. You can skip anytime — and re-open it later from the <strong>Help</strong> page.
        </p>
      </>
    )
  },
  {
    icon: LayoutDashboard,
    title: 'Dashboard — start every shift here',
    body: (
      <p>
        Plant health at a glance: stability status, instability index (0–100), metallisation forecast, current values for each process variable, and active alerts. If everything is green, the kiln is in statistical control. If alerts appear, drill into them.
      </p>
    )
  },
  {
    icon: Activity,
    title: 'Live Process — full SPC control charts',
    body: (
      <p>
        Time-series charts with Upper Control Limit, Center Line, and Lower Control Limit drawn from the first 30 minutes of baseline data. Open this when an alert fires to see exactly when the violation started.
      </p>
    )
  },
  {
    icon: BrainCircuit,
    title: 'Intelligence — AI Root Cause Analysis',
    body: (
      <p>
        Sends the current SPC signals to a 70B language model running on NVIDIA's free endpoint. Returns 2–4 ranked probable causes with confidence scores, citing the exact SPC rules that fired. Click "Analyze Now" when you want a second opinion.
      </p>
    )
  },
  {
    icon: FlaskConical,
    title: 'Try the demo: inject an anomaly',
    body: (
      <>
        <p className="mb-2">
          Go to <strong>Simulation</strong> → select <strong>Airflow Drop</strong> → magnitude <strong>1.5</strong>, duration <strong>60</strong>. Inject it.
        </p>
        <p>
          Then watch the Dashboard for 3 minutes. The instability index will climb, alerts will appear, and the AI on the Intelligence page will correctly diagnose airflow as the cause.
        </p>
      </>
    )
  }
];

const WelcomeTour = ({ forceOpen, onClose }) => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (forceOpen) {
      setOpen(true);
      setStep(0);
      return;
    }
    try {
      const done = localStorage.getItem(STORAGE_KEY);
      if (!done) {
        setOpen(true);
        setStep(0);
      }
    } catch (_e) { /* ignore */ }
  }, [forceOpen]);

  const dismiss = (markDone = true) => {
    if (markDone) {
      try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_e) {}
    }
    setOpen(false);
    onClose?.();
  };

  if (!open) return null;

  const isLast = step === STEPS.length - 1;
  const isFirst = step === 0;
  const Current = STEPS[step];
  const Icon = Current.icon;

  return (
    <div
      data-testid="welcome-tour-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={() => dismiss(true)}
    >
      <div
        data-testid="welcome-tour-card"
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* progress bar */}
        <div className="h-1 bg-secondary">
          <div
            className="h-1 bg-[hsl(var(--primary))] transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        {/* close */}
        <div className="flex items-center justify-between px-5 pt-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono uppercase tracking-wider">
            <span>Step {step + 1} of {STEPS.length}</span>
          </div>
          <button
            onClick={() => dismiss(true)}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Close tour"
          >
            <X size={18}/>
          </button>
        </div>

        {/* body */}
        <div className="px-6 pt-3 pb-5">
          <div className="w-12 h-12 rounded-xl bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))] flex items-center justify-center mb-4">
            <Icon size={22}/>
          </div>
          <h2 className="text-xl font-display font-semibold mb-3 tracking-tight">{Current.title}</h2>
          <div className="text-sm leading-relaxed">{Current.body}</div>
        </div>

        {/* footer */}
        <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-border/60 mt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setStep(s => Math.max(0, s - 1))}
            disabled={isFirst}
            className="gap-1"
          >
            <ChevronLeft size={14}/> Back
          </Button>

          <div className="flex items-center gap-1">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  i === step ? 'bg-[hsl(var(--primary))]' :
                  i < step ? 'bg-foreground/40' : 'bg-secondary'
                }`}
              />
            ))}
          </div>

          {isLast ? (
            <Button
              size="sm"
              onClick={() => { dismiss(true); navigate('/simulate'); }}
              className="gap-1"
            >
              Try the demo <ChevronRight size={14}/>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => setStep(s => Math.min(STEPS.length - 1, s + 1))}
              className="gap-1"
            >
              Next <ChevronRight size={14}/>
            </Button>
          )}
        </div>

        {/* skip + help link */}
        <div className="px-5 pb-4 flex items-center justify-between text-[11px] text-muted-foreground">
          <button
            onClick={() => dismiss(true)}
            className="hover:text-foreground transition-colors"
          >
            Skip tour
          </button>
          <button
            onClick={() => { dismiss(true); navigate('/help'); }}
            className="flex items-center gap-1 hover:text-foreground transition-colors"
          >
            <BookOpen size={11}/> Open full guide instead
          </button>
        </div>
      </div>
    </div>
  );
};

export default WelcomeTour;
