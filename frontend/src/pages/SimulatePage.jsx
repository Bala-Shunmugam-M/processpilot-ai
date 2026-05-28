import { useEffect, useState } from 'react';
import { getAnomalies, injectAnomaly, resetSimulator, getSimState, getCurrent, getHistory } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { FlaskConical, RotateCcw, Zap, Play } from 'lucide-react';
import { toast } from 'sonner';
import SPCChart from '@/components/SPCChart';
import AlertFeed from '@/components/AlertFeed';
import StatusCard from '@/components/StatusCard';
import { fmt, fmtTime } from '@/lib/format';

const SimulatePage = () => {
  const [anomalies, setAnomalies] = useState([]);
  const [kind, setKind] = useState('airflow_drop');
  const [magnitude, setMagnitude] = useState([1.0]);
  const [duration, setDuration] = useState([50]);
  const [simState, setSimState] = useState(null);
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState({ rows: [], control_limits: {} });

  useEffect(() => {
    (async () => {
      try {
        const a = await getAnomalies();
        setAnomalies(a.anomalies || []);
      } catch (_e) {}
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const [s, c, h] = await Promise.all([getSimState(), getCurrent(), getHistory(60)]);
        if (cancelled) return;
        setSimState(s);
        setCurrent(c);
        setHistory(h);
      } catch (_e) {}
    };
    tick();
    const id = setInterval(tick, 3500);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const handleInject = async () => {
    try {
      const r = await injectAnomaly({ kind, magnitude: magnitude[0], duration_min: duration[0] });
      toast.success('Anomaly injected', { description: `${kind} · mag ${magnitude[0]} · ${duration[0]} min` });
      setSimState(prev => ({ ...(prev || {}), all_injections: [...(prev?.all_injections || []), r.injected] }));
    } catch (e) {
      toast.error('Injection failed', { description: e?.response?.data?.detail || e.message });
    }
  };

  const handleReset = async () => {
    try {
      await resetSimulator();
      toast.success('Simulation reset', { description: 'All active injections cleared' });
    } catch (e) {
      toast.error('Reset failed');
    }
  };

  const selectedAnomaly = anomalies.find(a => a.kind === kind);
  const a = current?.analysis;
  const active = simState?.active_injections || [];
  const ruleChips = Array.from(new Set((a?.signals || []).flatMap(s => s.rules)));

  // pick the chart most relevant to the selected anomaly
  const impactedVar = (() => {
    switch (kind) {
      case 'airflow_drop': return 'airflow_primary_nm3h';
      case 'temp_spike': return 'kiln_temp_reduction_c';
      case 'moisture_surge': return 'moisture_pct';
      case 'rpm_fluctuation': return 'kiln_rpm';
      case 'feed_imbalance': return 'feed_rate_tph';
      default: return 'kiln_temp_reduction_c';
    }
  })();
  const impactedLabel = current?.display_vars?.find(v => v.key === impactedVar)?.label || impactedVar;
  const impactedUnit = current?.display_vars?.find(v => v.key === impactedVar)?.unit || '';
  const cl = history?.control_limits?.[impactedVar];

  return (
    <div className="space-y-6" data-testid="simulate-page">
      <div className="flex flex-wrap items-baseline gap-3 justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold flex items-center gap-2">
            <FlaskConical size={22}/> Simulation Panel
          </h1>
          <p className="text-sm text-muted-foreground">Inject controlled anomalies to validate predictive intelligence</p>
        </div>
        <div className="flex items-center gap-2">
          {active.length > 0 && (
            <Badge className="bg-[hsl(var(--status-warning-bg))] text-[hsl(var(--status-warning))] hover:bg-[hsl(var(--status-warning-bg))]">
              <Zap size={12} className="mr-1"/>{active.length} active
            </Badge>
          )}
          <Button variant="outline" onClick={handleReset} data-testid="simulation-reset-baseline-button">
            <RotateCcw size={16} className="mr-2"/>Reset baseline
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4 lg:gap-6">
        {/* Injection panel */}
        <div className="col-span-12 lg:col-span-5" data-testid="anomaly-injection-panel">
          <Card className="bg-white">
            <CardHeader className="py-4 px-5">
              <CardTitle className="text-sm font-semibold tracking-wide">Inject anomaly</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2 space-y-5">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Anomaly type</label>
                <Select value={kind} onValueChange={setKind}>
                  <SelectTrigger data-testid="anomaly-type-select" className="mt-1">
                    <SelectValue/>
                  </SelectTrigger>
                  <SelectContent>
                    {anomalies.map(a => (
                      <SelectItem key={a.kind} value={a.kind}>{a.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedAnomaly && (
                  <p className="text-xs text-muted-foreground mt-2">{selectedAnomaly.description}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Magnitude</label>
                  <span className="text-xs font-mono">{magnitude[0].toFixed(2)}×</span>
                </div>
                <Slider
                  data-testid="anomaly-magnitude-slider"
                  min={0.1} max={2.5} step={0.1}
                  value={magnitude}
                  onValueChange={setMagnitude}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Duration</label>
                  <span className="text-xs font-mono">{duration[0]} min</span>
                </div>
                <Slider
                  data-testid="anomaly-duration-slider"
                  min={5} max={240} step={5}
                  value={duration}
                  onValueChange={setDuration}
                />
              </div>

              <Button onClick={handleInject} className="w-full" data-testid="anomaly-inject-button">
                <Play size={16} className="mr-2"/>Inject anomaly
              </Button>

              {active.length > 0 && (
                <div className="border-t border-border pt-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Active injections</div>
                  <ul className="space-y-1.5">
                    {active.map((inj, i) => (
                      <li key={i} className="flex items-center justify-between text-xs">
                        <span className="font-mono">{inj.kind}</span>
                        <span className="text-muted-foreground">mag {fmt(inj.magnitude, 2)} · dur {inj.duration} min</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live impact view */}
        <div className="col-span-12 lg:col-span-7 space-y-4">
          <StatusCard
            status={a?.status}
            instability={a?.instability_index}
            signalsCount={(a?.signals || []).length}
            lastUpdated={fmtTime(current?.snapshot?.ts)}
            ruleChips={ruleChips}
          />
          <SPCChart
            data={history?.rows || []}
            varKey={impactedVar}
            label={`${impactedLabel} · live impact`}
            unit={impactedUnit}
            ucl={cl?.ucl}
            lcl={cl?.lcl}
            cl={cl?.cl}
            height={240}
            testid={`spc-chart-impact-${impactedVar}`}
          />
          <AlertFeed alerts={current?.alerts || []} title="Live alerts during simulation" maxHeight="260px"/>
        </div>
      </div>

      {/* Timeline of all injections */}
      <Card>
        <CardHeader className="py-4 px-5">
          <CardTitle className="text-sm font-semibold tracking-wide">Injection timeline</CardTitle>
        </CardHeader>
        <CardContent className="p-5 pt-2">
          {(simState?.all_injections || []).length === 0 ? (
            <div className="text-sm text-muted-foreground">No injections yet.</div>
          ) : (
            <ul className="divide-y divide-border">
              {(simState?.all_injections || []).map((inj, i) => (
                <li key={i} className="flex items-center justify-between py-2 text-sm" data-testid="injection-row">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{inj.kind}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{fmtTime(inj.injected_at)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground font-mono">mag {fmt(inj.magnitude, 2)} · {inj.duration} min · t_start {inj.start}</div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SimulatePage;
