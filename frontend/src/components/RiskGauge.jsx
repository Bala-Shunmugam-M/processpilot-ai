import { Card, CardContent } from '@/components/ui/card';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';

const zoneFor = (v) => {
  if (v < 35)  return { label: 'Stable',    color: 'hsl(var(--status-stable))' };
  if (v < 60)  return { label: 'Warning',   color: 'hsl(var(--status-warning))' };
  if (v < 80)  return { label: 'Drift',     color: 'hsl(var(--status-drift))' };
  return       { label: 'High Risk', color: 'hsl(var(--status-highrisk))' };
};

const RiskGauge = ({ value = 0 }) => {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  const zone = zoneFor(v);
  const data = [{ name: 'risk', value: v, fill: zone.color }];
  return (
    <Card data-testid="instability-index-gauge" className="bg-white h-full">
      <CardContent className="p-5 h-full flex flex-col">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Risk Gauge</div>
        <div className="text-sm font-medium">Instability Index</div>
        <div className="flex-1 min-h-[160px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              data={data}
              innerRadius="72%"
              outerRadius="100%"
              startAngle={210}
              endAngle={-30}
              barSize={14}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar background={{ fill: 'hsl(var(--muted))' }} dataKey="value" cornerRadius={9} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="font-mono text-3xl font-semibold" style={{ color: zone.color }}>
              {v.toFixed(0)}
            </div>
            <div className="text-xs text-muted-foreground">/ 100</div>
          </div>
        </div>
        <div className="text-xs mt-2 flex items-center justify-between">
          <span style={{ color: zone.color, fontWeight: 600 }}>{zone.label}</span>
          <span className="text-muted-foreground font-mono">0 35 60 80 100</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default RiskGauge;
