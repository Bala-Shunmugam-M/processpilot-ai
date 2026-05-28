import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, Activity, BrainCircuit, Clock,
  FlaskConical, Upload, BookOpen, PlayCircle, Workflow,
  AlertTriangle, ArrowRight, GitBranch
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const PAGES = [
  {
    icon: LayoutDashboard, to: '/', name: 'Dashboard',
    purpose: 'A single-screen overview of plant health: stability status, instability index, metallisation forecast, last reading per process variable, and active alerts.',
    workflow: 'Open this first every shift. If the status bar is green (STABLE) and no alerts are active, the kiln is in statistical control. If it shows WARNING or HIGH_RISK, scan the alerts on the right and the variable cards below to see which inputs drifted.'
  },
  {
    icon: Activity, to: '/live', name: 'Live Process',
    purpose: 'Full SPC control charts (UCL, CL, LCL) for each of the 10 process variables, updated every 3 seconds.',
    workflow: 'When an alert fires on the Dashboard, come here to inspect the actual time-series and see when the violation started, how severe it is, and whether it is a single point or a trend.'
  },
  {
    icon: BrainCircuit, to: '/intelligence', name: 'Intelligence',
    purpose: 'AI-powered Root Cause Analysis. Sends the current SPC signals + variable baselines to a large language model (Llama 3.1 70B on NVIDIA), which returns ranked probable causes with confidence scores and recommended actions.',
    workflow: 'Click "Analyze Now" when the plant is in WARNING or HIGH_RISK. Wait 10–40 seconds. Read the ranked causes (highest-confidence first), then act on the priority-1 recommendation. The model cites the exact SPC rules that fired, so every conclusion is traceable.'
  },
  {
    icon: Clock, to: '/shifts', name: 'Shifts',
    purpose: 'Compare metallisation consistency and variance across shifts A, B, and C.',
    workflow: 'Use this to detect operator-driven or time-of-day patterns. If Shift B consistently shows higher variance, the issue is a shift practice — operator training, handover discipline, or setpoint adherence — not a process problem.'
  },
  {
    icon: FlaskConical, to: '/simulate', name: 'Simulation',
    purpose: 'Inject one of five process anomalies (airflow drop, temperature spike, moisture surge, RPM fluctuation, feed imbalance) with configurable magnitude and duration.',
    workflow: 'This is how you stress-test the platform. Inject "Airflow Drop" at magnitude 1.5 for 60 minutes. Watch the Dashboard for 5 minutes — the instability index will climb, alerts will appear, and clicking "Analyze with AI" mid-incident will produce a diagnosis. Use this for demos and validation.'
  },
  {
    icon: Upload, to: '/upload', name: 'CSV Analysis',
    purpose: 'Upload historical kiln data (CSV) to retrospectively detect drift periods, rank the most variable parameters, and replay the stability timeline.',
    workflow: 'After a quality incident, upload the shift logs from the affected period. The system marks every drift window automatically and ranks which variables contributed most to instability — letting you build the after-action report from data, not opinion.'
  }
];

const SECTIONS_TO_REMEMBER = [
  {
    title: 'Instability Index (0–100)',
    body: 'A weighted composite of all SPC signals firing across all variables. Below 20 = stable. 20–45 = warning. 45–70 = drift. Above 70 = high risk. The weights are deterministic — see backend/stability_engine.py for the exact formula.'
  },
  {
    title: 'Western Electric Rules (R1–R4)',
    body: 'Classical industrial SPC rules. R1 = a single point beyond ±3σ. R2 = 2 of 3 consecutive points beyond ±2σ on the same side. R3 = 4 of 5 beyond ±1σ on the same side. R4 = 8 consecutive points on the same side of the centre line. The AI module references these rule names directly in its diagnosis.'
  },
  {
    title: 'Metallisation %',
    body: 'The critical output quality variable in DRI production. Target ≥ 90.0%. Calculated in the simulator from a physics-aware formula: metallisation = 92 × t_score − o2_penalty − moisture_penalty − coal/feed_ratio_penalty.'
  },
  {
    title: 'Forecast ETA',
    body: 'A linear regression on the last 30 minutes of metallisation values projects 90 minutes ahead. If the projection crosses below target, the system computes how many minutes remain until breach — giving the operator a head start to intervene.'
  }
];

const HelpPage = () => {
  useEffect(() => { document.title = 'Help · ProcessPilot AI'; }, []);

  return (
    <div className="space-y-8 max-w-5xl">
      {/* HEADER */}
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <BookOpen size={16}/>
          <span className="uppercase tracking-wider font-mono text-xs">User Guide</span>
        </div>
        <h1 className="text-3xl font-display font-bold tracking-tight">How to use ProcessPilot AI</h1>
        <p className="text-muted-foreground max-w-2xl leading-relaxed">
          ProcessPilot AI is an industrial process stability intelligence platform for sponge iron / DRI rotary kiln operations. It monitors process variation in real time, detects drift before quality is lost, and produces explainable root-cause diagnoses. This page is your reference manual — bookmark it.
        </p>
      </header>

      {/* WHY IT EXISTS */}
      <Card className="border-l-4 border-l-amber-500">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle size={18} className="text-amber-600"/>
            Why this product exists
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed space-y-3 text-muted-foreground">
          <p>
            In a sponge iron plant, metallisation percentage is the critical output quality. When it drifts below target, downstream steelmaking becomes unstable, fuel efficiency drops, and rejection rises. Most plants notice the drift <em>after</em> quality has already deteriorated — by which point the cost is already incurred.
          </p>
          <p>
            ProcessPilot AI shortens that detection window. Statistical Process Control (SPC) catches small persistent shifts that operators miss. A composite Instability Index combines multiple detectors into one number that a Production Manager can act on. The AI Root Cause module translates raw SPC signals into operational language with ranked recommendations.
          </p>
          <p className="text-foreground">
            The product is built around one question: <strong>"Is the process becoming unstable, and what is causing it?"</strong> Everything in the UI exists to answer that question quickly.
          </p>
        </CardContent>
      </Card>

      {/* RECOMMENDED FIRST-TIME DEMO */}
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <PlayCircle size={18} className="text-blue-600"/>
            Recommended demo flow (5 minutes)
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed space-y-2 text-muted-foreground">
          <ol className="list-decimal list-inside space-y-2">
            <li>Open the <strong>Dashboard</strong>. Observe the live process variables updating every 3 seconds. Status should be STABLE or WARNING by default.</li>
            <li>Go to <strong>Simulation</strong>. Select <strong>"Airflow Drop"</strong>, set magnitude to <strong>1.5</strong>, duration to <strong>60</strong>. Click "Inject anomaly".</li>
            <li>Return to the <strong>Dashboard</strong> and wait 2–3 minutes. Watch the instability index climb, alerts appear on the right, and variable cards turn amber/red.</li>
            <li>Open the <strong>Intelligence</strong> page and click <strong>"Analyze Now"</strong>. Wait 10–40 seconds. Read the ranked causes and recommendations.</li>
            <li>Click through <strong>Live Process</strong> to see the SPC control charts and confirm the visual story matches what the AI diagnosed.</li>
          </ol>
          <p className="pt-2 text-foreground">
            This demonstrates the full loop: drift injection → statistical detection → AI diagnosis → operator action. It is the single most valuable thing to show in a demo or interview.
          </p>
        </CardContent>
      </Card>

      {/* PAGE BY PAGE */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm">
          <Workflow size={16}/>
          <h2 className="text-xl font-display font-semibold">What each page does</h2>
        </div>
        <div className="grid gap-3">
          {PAGES.map(p => {
            const Icon = p.icon;
            return (
              <Card key={p.to}>
                <CardContent className="p-5 flex gap-4">
                  <div className="shrink-0 w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                    <Icon size={18} className="text-foreground"/>
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-base">{p.name}</h3>
                      <Link to={p.to}>
                        <Button variant="ghost" size="sm" className="text-xs gap-1">
                          Open <ArrowRight size={12}/>
                        </Button>
                      </Link>
                    </div>
                    <p className="text-sm text-muted-foreground"><strong className="text-foreground">Purpose:</strong> {p.purpose}</p>
                    <p className="text-sm text-muted-foreground"><strong className="text-foreground">How to use:</strong> {p.workflow}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* CORE CONCEPTS */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm">
          <GitBranch size={16}/>
          <h2 className="text-xl font-display font-semibold">Core concepts</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {SECTIONS_TO_REMEMBER.map(s => (
            <Card key={s.title}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">{s.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground leading-relaxed">{s.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* ARCHITECTURE */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Under the hood</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3 leading-relaxed">
          <p>
            <strong className="text-foreground">Frontend:</strong> React + Tailwind + Recharts. Polls the backend every 3 seconds.
          </p>
          <p>
            <strong className="text-foreground">Backend:</strong> FastAPI (Python). Runs an async kiln simulator that generates one tick per 3 seconds (each tick = 1 simulated minute). Persists every tick to MongoDB.
          </p>
          <p>
            <strong className="text-foreground">Stability Engine:</strong> NumPy + Pandas. Computes 3σ control limits from the first 30 ticks, then evaluates Western Electric rules R1–R4, CUSUM, and a rolling-std inflation ratio on every tick. Combines them into the composite Instability Index.
          </p>
          <p>
            <strong className="text-foreground">AI Intelligence:</strong> Llama 3.1 70B served through NVIDIA's OpenAI-compatible endpoint at <code className="text-xs font-mono bg-secondary px-1 py-0.5 rounded">integrate.api.nvidia.com</code>. The model receives a JSON snapshot of the current analysis and returns structured root causes + recommendations.
          </p>
          <p>
            <strong className="text-foreground">Database:</strong> MongoDB Community Edition. Stores process ticks, alerts, intelligence runs, and CSV analysis results.
          </p>
        </CardContent>
      </Card>

      {/* FOOTER */}
      <div className="text-xs text-muted-foreground pt-4 border-t border-border">
        Need to re-watch the welcome tour? Click the <strong>Help</strong> icon in the top bar.
      </div>
    </div>
  );
};

export default HelpPage;
