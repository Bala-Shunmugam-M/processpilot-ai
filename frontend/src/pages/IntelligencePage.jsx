import { useEffect, useState } from 'react';
import { analyzeIntelligence, getIntelligenceLatest, getCurrent } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { BrainCircuit, AlertTriangle, ClipboardList, Lightbulb, Sparkles, RefreshCcw } from 'lucide-react';
import { toast } from 'sonner';
import { fmt, fmtTime } from '@/lib/format';

const riskColor = (r) => {
  if (r === 'high') return 'hsl(var(--status-highrisk))';
  if (r === 'medium') return 'hsl(var(--status-drift))';
  return 'hsl(var(--status-stable))';
};

const priorityBadge = (p) => {
  if (p <= 1) return { bg: 'hsl(var(--status-highrisk-bg))', color: 'hsl(var(--status-highrisk))', label: 'P1' };
  if (p <= 2) return { bg: 'hsl(var(--status-drift-bg))',    color: 'hsl(var(--status-drift))',    label: 'P2' };
  if (p <= 3) return { bg: 'hsl(var(--status-warning-bg))',  color: 'hsl(var(--status-warning))',  label: 'P3' };
  return       { bg: 'hsl(var(--muted))',                     color: 'hsl(var(--muted-foreground))',label: `P${p}` };
};

const IntelligencePage = () => {
  const [latest, setLatest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [l, c] = await Promise.all([getIntelligenceLatest(), getCurrent()]);
        if (!cancelled) {
          if (l && !l.empty) setLatest(l);
          setCurrent(c);
        }
      } catch (_e) {}
    })();
    return () => { cancelled = true; };
  }, []);

  const runAnalyze = async () => {
    setLoading(true);
    try {
      const res = await analyzeIntelligence();
      setLatest(res);
      toast.success('AI analysis complete', { description: `${(res?.llm?.root_causes || []).length} root cause(s) identified` });
    } catch (e) {
      const msg = e?.response?.data?.detail || (e?.code === 'ECONNABORTED' ? 'LLM took too long (>90s). Please try again.' : e.message) || 'Analysis failed';
      toast.error('Analysis failed', { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const llm = latest?.llm;
  const analysis = latest?.analysis;

  return (
    <div className="space-y-6" data-testid="intelligence-page">
      {/* Header */}
      <div className="flex flex-wrap items-baseline gap-3 justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold flex items-center gap-2">
            <BrainCircuit size={22} className="text-[hsl(var(--brand-cyan))]"/>
            Intelligence Center
          </h1>
          <p className="text-sm text-muted-foreground">AI-powered root cause + corrective recommendations (Llama 3.1 70B via NVIDIA)</p>
        </div>
        <div className="flex items-center gap-2">
          {latest?.ts && <span className="text-xs text-muted-foreground font-mono">Last run: {fmtTime(latest.ts)}</span>}
          <Button
            onClick={runAnalyze}
            disabled={loading || !current?.ready}
            data-testid="intelligence-analyze-now-button"
          >
            {loading ? <RefreshCcw size={16} className="mr-2 animate-spin"/> : <Sparkles size={16} className="mr-2"/>}
            {loading ? 'Analyzing…' : 'Analyze Now'}
          </Button>
        </div>
      </div>

      {/* Snapshot context */}
      {analysis && (
        <Card className="bg-white">
          <CardContent className="p-4 grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Status</div>
              <div className="font-display text-lg font-semibold">{analysis.status}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Instability index</div>
              <div className="font-mono text-lg font-semibold">{fmt(analysis.instability_index, 1)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Metallisation</div>
              <div className="font-mono text-lg font-semibold">{fmt(analysis.metallisation_now, 2)}%</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Forecast (90 min)</div>
              <div className="font-mono text-lg font-semibold">{fmt(analysis?.forecast?.predicted, 2)}%</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Triggered signals</div>
              <div className="font-mono text-lg font-semibold">{(analysis.signals || []).length}</div>
            </div>
          </CardContent>
        </Card>
      )}

      {!llm && !loading && (
        <Card>
          <CardContent className="p-8 flex flex-col items-center text-center gap-3">
            <BrainCircuit size={36} className="text-muted-foreground"/>
            <div className="font-display text-lg font-semibold">Ready to analyze the kiln</div>
            <p className="text-sm text-muted-foreground max-w-xl">
              Click <span className="font-semibold">Analyze Now</span> to ask the AI to interpret the
              current statistical signals, identify probable root causes (with confidence),
              and propose corrective actions tailored for DRI rotary kiln operations.
            </p>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card data-testid="intelligence-analyzing-state">
          <CardContent className="p-8 flex flex-col items-center text-center gap-3">
            <RefreshCcw size={32} className="text-[hsl(var(--brand-cyan))] animate-spin"/>
            <div className="font-display text-lg font-semibold">Analyzing kiln state…</div>
            <p className="text-sm text-muted-foreground max-w-xl">
              Llama 3.1 70B is interpreting your SPC signals, CUSUM drift, and forecast.
              This typically takes 10–30 seconds.
            </p>
          </CardContent>
        </Card>
      )}

      {llm && (
        <div className="grid grid-cols-12 gap-4 lg:gap-6">
          {/* Left: Tabs */}
          <div className="col-span-12 lg:col-span-7" data-testid="root-cause-intelligence-panel">
            <Card className="bg-white">
              <CardHeader className="py-4 px-5">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold tracking-wide">
                  <AlertTriangle size={16} className="text-[hsl(var(--status-drift))]"/>
                  Root cause intelligence
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-2">
                <Tabs defaultValue="causes">
                  <TabsList>
                    <TabsTrigger value="causes" data-testid="tab-causes">Ranked causes</TabsTrigger>
                    <TabsTrigger value="narrative" data-testid="tab-narrative">Narrative</TabsTrigger>
                    <TabsTrigger value="evidence" data-testid="tab-evidence">Evidence</TabsTrigger>
                  </TabsList>
                  <TabsContent value="causes" className="mt-4 space-y-4">
                    {(llm.root_causes || []).map((c, i) => (
                      <div key={i} className="rounded-lg border border-border p-4" data-testid="root-cause-row">
                        <div className="flex items-center justify-between gap-3">
                          <div className="font-medium text-[15px]">{c.cause}</div>
                          <span className="text-xs font-mono px-2 py-0.5 rounded-full border"
                            style={{ borderColor: 'hsl(var(--brand-cyan))', color: 'hsl(var(--brand-cyan))' }}>
                            {c.confidence}% confidence
                          </span>
                        </div>
                        <Progress
                          value={Math.max(0, Math.min(100, c.confidence || 0))}
                          className="h-1.5 mt-2"
                        />
                        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{c.explanation}</p>
                        {(c.signals || []).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {(c.signals || []).map((s, j) => (
                              <span key={j} className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border text-muted-foreground bg-[hsl(var(--muted))]/60">
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </TabsContent>
                  <TabsContent value="narrative" className="mt-4" data-testid="root-cause-narrative">
                    <p className="text-[15px] leading-relaxed max-w-prose">{llm.narrative}</p>
                    {llm.predicted_impact && (
                      <>
                        <Separator className="my-4"/>
                        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">If untreated</div>
                        <p className="text-sm leading-relaxed max-w-prose">{llm.predicted_impact}</p>
                      </>
                    )}
                  </TabsContent>
                  <TabsContent value="evidence" className="mt-4 space-y-3" data-testid="evidence-tab">
                    {(analysis?.signals || []).slice(0, 8).map((s, i) => (
                      <div key={i} className="flex items-start justify-between gap-3 border border-border rounded-lg p-3">
                        <div>
                          <div className="font-medium">{s.variable_label}</div>
                          <div className="text-[11px] font-mono text-muted-foreground">
                            z={fmt(s.z, 2)} · last={fmt(s.last, 2)} · rstd_ratio={fmt(s.rolling_std_ratio, 2)}
                          </div>
                          {s.rules?.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {s.rules.map((r, j) => (
                                <Badge key={j} variant="outline" className="text-[10px] font-mono">{r}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="text-xs font-mono text-muted-foreground">sev {s.severity}</span>
                      </div>
                    ))}
                    {(analysis?.signals || []).length === 0 && (
                      <div className="text-sm text-muted-foreground">No statistical signals.</div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* Right: Recommendations */}
          <div className="col-span-12 lg:col-span-5" data-testid="ai-recommendations-list">
            <Card className="bg-white">
              <CardHeader className="py-4 px-5">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold tracking-wide">
                  <Lightbulb size={16} className="text-[hsl(var(--status-warning))]"/>
                  Recommended actions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-2 space-y-3">
                {(llm.recommendations || []).map((r, i) => {
                  const pb = priorityBadge(r.priority || 5);
                  return (
                    <div key={i} className="rounded-lg border border-border p-4" data-testid="ai-recommendation-card">
                      <div className="flex items-center justify-between gap-3">
                        <div className="font-medium">{r.action}</div>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                          style={{ background: pb.bg, color: pb.color }}>{pb.label}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1.5">{r.expected_effect}</p>
                      <div className="mt-2 flex items-center gap-3 text-xs">
                        <span className="font-mono" style={{ color: riskColor(r.risk) }}>risk: {r.risk}</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {(llm.next_checks || []).length > 0 && (
              <Card className="bg-white mt-4">
                <CardHeader className="py-4 px-5">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold tracking-wide">
                    <ClipboardList size={16}/>
                    Next checks
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-2">
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
                    {(llm.next_checks || []).map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default IntelligencePage;
