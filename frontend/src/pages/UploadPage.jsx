import { useRef, useState } from 'react';
import { uploadCsv } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip, ReferenceLine, ReferenceArea, CartesianGrid } from 'recharts';
import { fmt } from '@/lib/format';

const statusColor = (s) => {
  if (s === 'HIGH_RISK') return 'hsl(var(--status-highrisk))';
  if (s === 'DRIFT') return 'hsl(var(--status-drift))';
  if (s === 'WARNING') return 'hsl(var(--status-warning))';
  return 'hsl(var(--status-stable))';
};

const UploadPage = () => {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const onChoose = () => fileInputRef.current?.click();
  const onFile = (f) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.csv')) {
      toast.error('Only .csv files supported'); return;
    }
    setFile(f);
  };
  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    onFile(f);
  };

  const onAnalyze = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await uploadCsv(file);
      setReport(r);
      toast.success('CSV analyzed', { description: `${r?.report?.rows || 0} rows processed` });
    } catch (e) {
      const msg = e?.response?.data?.detail || e.message || 'Upload failed';
      toast.error('Analyze failed', { description: msg });
    } finally {
      setBusy(false);
    }
  };

  const r = report?.report;
  const series = r?.series || [];
  const drifts = r?.drift_periods || [];
  const ranking = r?.variable_ranking || [];
  const timeline = r?.timeline || [];

  return (
    <div className="space-y-6" data-testid="upload-page">
      <div>
        <h1 className="font-display text-2xl font-semibold flex items-center gap-2">
          <Upload size={22}/> CSV Historical Analysis
        </h1>
        <p className="text-sm text-muted-foreground">Upload historical kiln logs to detect drift periods and rank variability</p>
      </div>

      {/* Upload zone */}
      <Card>
        <CardContent className="p-5">
          <div
            data-testid="csv-upload-dropzone"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors ${
              dragOver ? 'border-[hsl(var(--brand-cyan))] bg-[hsl(var(--accent))]/50' : 'border-border bg-[hsl(var(--muted))]/30 hover:bg-[hsl(var(--muted))]/50'
            }`}
          >
            <Upload size={28} className="text-muted-foreground"/>
            <div className="mt-2 font-medium">Drop a kiln CSV here, or click to browse</div>
            <div className="text-xs text-muted-foreground mt-1">
              Columns supported: kiln_temp_reduction_c, kiln_temp_preheat_c, airflow_primary_nm3h, … metallisation_pct
            </div>
            <div className="mt-3 flex gap-2">
              <Button onClick={onChoose} variant="secondary">Choose file</Button>
              <Button onClick={onAnalyze} disabled={!file || busy} data-testid="csv-analyze-button">
                {busy ? 'Analyzing…' : 'Analyze'}
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              data-testid="csv-upload-input"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            {file && (
              <div className="mt-3 text-xs flex items-center gap-2 text-muted-foreground">
                <FileText size={14}/><span className="font-mono">{file.name}</span>
                <span>· {(file.size / 1024).toFixed(1)} KB</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {r && (
        <div className="grid grid-cols-12 gap-4 lg:gap-6" data-testid="historical-stability-report">
          {/* Summary */}
          <Card className="col-span-12 bg-white">
            <CardHeader className="py-4 px-5">
              <CardTitle className="text-sm font-semibold tracking-wide flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[hsl(var(--status-stable))]"/>
                Analysis summary · {report?.filename}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2 grid grid-cols-2 md:grid-cols-6 gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Rows</div>
                <div className="font-mono text-xl font-semibold">{r.rows}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Final status</div>
                <div className="font-mono text-xl font-semibold" style={{ color: statusColor(r.final_status) }}>{r.final_status}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Final instability</div>
                <div className="font-mono text-xl font-semibold">{fmt(r.final_instability, 1)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Metallisation mean</div>
                <div className="font-mono text-xl font-semibold">{fmt(r.metallisation.mean, 2)}%</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Min / Max</div>
                <div className="font-mono text-xl font-semibold">{fmt(r.metallisation.min, 2)} / {fmt(r.metallisation.max, 2)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">% below target</div>
                <div className="font-mono text-xl font-semibold">{fmt(r.metallisation.below_target_pct, 1)}%</div>
              </div>
            </CardContent>
          </Card>

          {/* Metallisation chart with drift shaded */}
          <Card className="col-span-12 lg:col-span-8 bg-white">
            <CardHeader className="py-4 px-5">
              <CardTitle className="text-sm font-semibold tracking-wide">Metallisation timeline (drift periods shaded)</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2" style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                  <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 6"/>
                  <XAxis dataKey="i" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false}/>
                  <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']}/>
                  <Tooltip contentStyle={{ fontSize: 12 }} formatter={(v) => fmt(v, 2)} labelFormatter={(l) => `row ${l}`}/>
                  <ReferenceLine y={90} stroke="hsl(var(--status-drift))" strokeDasharray="4 4"/>
                  {drifts.map((d, i) => (
                    <ReferenceArea key={i} x1={d.start} x2={d.end} fill="hsla(24,94%,45%,0.10)"/>
                  ))}
                  <Line type="monotone" dataKey="metallisation_pct" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} isAnimationActive={false}/>
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Variable ranking */}
          <Card className="col-span-12 lg:col-span-4 bg-white">
            <CardHeader className="py-4 px-5">
              <CardTitle className="text-sm font-semibold tracking-wide">Variability ranking</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2 space-y-3">
              {ranking.map((rk, i) => (
                <div key={rk.variable}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate">{rk.label}</span>
                    <span className="font-mono text-xs">{fmt(rk.variability_ratio, 2)}×</span>
                  </div>
                  <Progress value={Math.min(100, (rk.variability_ratio || 1) * 30)} className="h-1.5 mt-1"/>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Drift periods list */}
          <Card className="col-span-12 bg-white">
            <CardHeader className="py-4 px-5">
              <CardTitle className="text-sm font-semibold tracking-wide">Detected drift periods</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2">
              {drifts.length === 0 ? (
                <div className="text-sm text-muted-foreground">No drift or high-risk windows detected.</div>
              ) : (
                <ul className="divide-y divide-border">
                  {drifts.map((d, i) => (
                    <li key={i} className="flex items-center justify-between py-2 text-sm">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="font-mono">window {i + 1}</Badge>
                        <span className="text-muted-foreground">rows <span className="font-mono">{d.start} → {d.end}</span></span>
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">length: {d.len} rows</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Status timeline mini-strip */}
          {timeline.length > 0 && (
            <Card className="col-span-12 bg-white">
              <CardHeader className="py-4 px-5">
                <CardTitle className="text-sm font-semibold tracking-wide">Instability index timeline</CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-2" style={{ height: 160 }}>
                <ResponsiveContainer>
                  <LineChart data={timeline} margin={{ top: 4, right: 20, bottom: 4, left: 0 }}>
                    <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 6"/>
                    <XAxis dataKey="i" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false}/>
                    <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} domain={[0, 100]}/>
                    <Tooltip contentStyle={{ fontSize: 12 }} formatter={(v) => fmt(v, 1)}/>
                    <ReferenceLine y={20} stroke="hsl(var(--status-stable))" strokeDasharray="3 3"/>
                    <ReferenceLine y={45} stroke="hsl(var(--status-warning))" strokeDasharray="3 3"/>
                    <ReferenceLine y={70} stroke="hsl(var(--status-drift))" strokeDasharray="3 3"/>
                    <Line type="monotone" dataKey="instability" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} isAnimationActive={false}/>
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default UploadPage;
