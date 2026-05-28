import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrent, getHistory } from '@/lib/api';
import StatusCard from '@/components/StatusCard';
import RiskGauge from '@/components/RiskGauge';
import MetallisationForecast from '@/components/MetallisationForecast';
import AlertFeed from '@/components/AlertFeed';
import SPCChart from '@/components/SPCChart';
import ProcessVariableCard from '@/components/ProcessVariableCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Activity, BrainCircuit, FlaskConical } from 'lucide-react';
import { fmt, fmtTime } from '@/lib/format';

const RULE_LABEL = {
  R1_beyond_3sigma: 'WE Rule 1: 3σ',
  R2_two_of_three_beyond_2sigma: 'WE Rule 2: 2/3@2σ',
  R3_four_of_five_beyond_1sigma: 'WE Rule 3: 4/5@1σ',
  R4_eight_on_one_side: 'WE Rule 4: 8 on side',
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState({ rows: [], control_limits: {} });

  useEffect(() => {
    let cancelled = false;
    const fetchAll = async () => {
      try {
        const [c, h] = await Promise.all([getCurrent(), getHistory(60)]);
        if (cancelled) return;
        setCurrent(c);
        setHistory(h);
      } catch (_e) { /* ignore */ }
    };
    fetchAll();
    const id = setInterval(fetchAll, 4000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const a = current?.analysis;
  const snap = current?.snapshot;
  const alerts = current?.alerts || [];
  const displayVars = current?.display_vars || [];
  const target = current?.metallisation_target ?? 90;

  const ruleChips = Array.from(new Set((a?.signals || []).flatMap(s => s.rules))).map(r => RULE_LABEL[r] || r);

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Hero band */}
      <div className="pp-hero-band -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-4 border-b border-border">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">Production Overview</h1>
            <p className="text-sm text-muted-foreground">DRI Kiln · Stability intelligence at a glance</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/live')} data-testid="goto-live-button">
              <Activity size={16} className="mr-2"/>Live Process
            </Button>
            <Button onClick={() => navigate('/intelligence')} data-testid="goto-intelligence-button">
              <BrainCircuit size={16} className="mr-2"/>Analyze with AI
            </Button>
            <Button variant="secondary" onClick={() => navigate('/simulate')} data-testid="goto-simulate-button">
              <FlaskConical size={16} className="mr-2"/>Simulate
            </Button>
          </div>
        </div>
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-12 gap-4 lg:gap-6">
        <div className="col-span-12 lg:col-span-6">
          <StatusCard
            status={a?.status}
            instability={a?.instability_index}
            signalsCount={(a?.signals || []).length}
            lastUpdated={fmtTime(snap?.ts)}
            ruleChips={ruleChips}
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <RiskGauge value={a?.instability_index || 0} />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <MetallisationForecast
            forecast={a?.forecast}
            current={a?.metallisation_now}
            target={target}
            series={history?.rows || []}
          />
        </div>
      </div>

      {/* Row 2: variable cards + alerts */}
      <div className="grid grid-cols-12 gap-4 lg:gap-6">
        <div className="col-span-12 xl:col-span-8">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {displayVars.slice(0, 10).map(v => {
              const hist = (history?.rows || []).map(r => r[v.key]);
              const meta = a?.variables?.[v.key];
              return (
                <ProcessVariableCard
                  key={v.key}
                  label={v.label}
                  unit={v.unit}
                  value={snap?.[v.key]}
                  mean={meta?.mean}
                  z={meta?.z}
                  history={hist}
                />
              );
            })}
          </div>
        </div>
        <div className="col-span-12 xl:col-span-4">
          <AlertFeed alerts={alerts} maxHeight="480px"/>
        </div>
      </div>

      {/* Row 3: mini SPC charts grid */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="font-display text-base font-semibold">Process Variables · SPC overview</div>
              <div className="text-xs text-muted-foreground">Western Electric rules + control limits</div>
            </div>
            <Button variant="link" className="text-xs" onClick={() => navigate('/live')}>Open Live View →</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {displayVars.slice(0, 8).map(v => {
              const cl = history?.control_limits?.[v.key];
              return (
                <SPCChart
                  key={v.key}
                  data={history?.rows || []}
                  varKey={v.key}
                  label={v.label}
                  unit={v.unit}
                  ucl={cl?.ucl}
                  lcl={cl?.lcl}
                  cl={cl?.cl}
                  height={140}
                  compact
                  testid={`spc-chart-${v.key}`}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Footer KPI strip */}
      <Card>
        <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Metallisation now</div>
            <div className="font-mono text-2xl font-semibold">{fmt(a?.metallisation_now, 2)}<span className="text-sm text-muted-foreground">%</span></div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Target</div>
            <div className="font-mono text-2xl font-semibold">{fmt(target, 1)}<span className="text-sm text-muted-foreground">%</span></div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Forecast (90 min)</div>
            <div className="font-mono text-2xl font-semibold">{fmt(a?.forecast?.predicted, 2)}<span className="text-sm text-muted-foreground">%</span></div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Triggered signals</div>
            <div className="font-mono text-2xl font-semibold">{(a?.signals || []).length}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardPage;
