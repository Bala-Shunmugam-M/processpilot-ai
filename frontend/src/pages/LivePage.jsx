import { useEffect, useState } from 'react';
import { getCurrent, getHistory } from '@/lib/api';
import SPCChart from '@/components/SPCChart';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { fmt, fmtTime } from '@/lib/format';
import { Badge } from '@/components/ui/badge';

const LivePage = () => {
  const [history, setHistory] = useState({ rows: [], control_limits: {} });
  const [current, setCurrent] = useState(null);
  const [minutes, setMinutes] = useState('60');

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const [c, h] = await Promise.all([getCurrent(), getHistory(Number(minutes))]);
        if (cancelled) return;
        setCurrent(c);
        setHistory(h);
      } catch (_e) { /* ignore */ }
    };
    tick();
    const id = setInterval(tick, 4000);
    return () => { cancelled = true; clearInterval(id); };
  }, [minutes]);

  const displayVars = current?.display_vars || [];
  const a = current?.analysis;

  return (
    <div className="space-y-6" data-testid="live-page">
      <div className="flex flex-wrap items-baseline gap-3 justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Live Process View</h1>
          <p className="text-sm text-muted-foreground">SPC charts with control limits and rule violations</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Time window</span>
          <Select value={minutes} onValueChange={setMinutes}>
            <SelectTrigger data-testid="time-range-select" className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">Last 30 min</SelectItem>
              <SelectItem value="60">Last 60 min</SelectItem>
              <SelectItem value="120">Last 2 h</SelectItem>
              <SelectItem value="240">Last 4 h</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Rule violations strip */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground mr-1">Active rule violations:</span>
            {(a?.signals || []).length === 0 ? (
              <span className="text-xs text-muted-foreground italic">None</span>
            ) : (
              (a?.signals || []).slice(0, 10).map((s, i) => (
                <Badge key={i} variant="outline" className="font-mono">
                  {s.variable_label} · z={fmt(s.z, 2)}
                </Badge>
              ))
            )}
            <span className="ml-auto text-xs text-muted-foreground font-mono">
              Last: {fmtTime(current?.snapshot?.ts)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 2-up SPC charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6">
        {displayVars.map(v => {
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
              height={260}
              testid={`spc-chart-${v.key}`}
            />
          );
        })}
      </div>
    </div>
  );
};

export default LivePage;
