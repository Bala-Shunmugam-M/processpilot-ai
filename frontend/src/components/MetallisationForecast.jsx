import { Card, CardContent } from '@/components/ui/card';
import { LineChart, Line, ResponsiveContainer, YAxis, ReferenceLine } from 'recharts';
import { fmt } from '@/lib/format';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';

const MetallisationForecast = ({ forecast, current, target = 90.0, series = [] }) => {
  const slope = forecast?.slope_per_min ?? 0;
  const Icon = slope < -0.001 ? TrendingDown : slope > 0.001 ? TrendingUp : Minus;
  const color = slope < -0.001 ? 'hsl(var(--status-drift))' : slope > 0.001 ? 'hsl(var(--status-stable))' : 'hsl(var(--muted-foreground))';
  const eta = forecast?.below_target_eta_min;
  const predicted = forecast?.predicted ?? current ?? null;
  const sparkData = (series || []).slice(-30).map((p, i) => ({ i, v: p.metallisation_pct }));
  return (
    <Card data-testid="metallisation-forecast-widget" className="bg-white h-full">
      <CardContent className="p-5 h-full flex flex-col">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Metallisation Forecast</div>
        <div className="text-sm font-medium">90-min horizon</div>
        <div className="mt-3 flex items-baseline gap-2">
          <div className="font-mono text-3xl font-semibold" data-testid="metallisation-forecast-value">{fmt(predicted, 2)}<span className="text-base text-muted-foreground">%</span></div>
          <div className="flex items-center gap-1 text-xs" style={{ color }}>
            <Icon size={14}/>
            <span className="font-mono">{slope >= 0 ? '+' : ''}{fmt(slope * 60, 3)}/h</span>
          </div>
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          Now <span className="font-mono">{fmt(current, 2)}%</span> · Target <span className="font-mono">{fmt(target, 1)}%</span>
        </div>
        {/* ETA */}
        <div className="mt-3">
          <div
            className="inline-flex items-center text-xs font-medium px-2 py-1 rounded-full"
            style={{
              backgroundColor: eta != null ? 'hsl(var(--status-drift-bg))' : 'hsl(var(--status-stable-bg))',
              color:           eta != null ? 'hsl(var(--status-drift))'    : 'hsl(var(--status-stable))',
            }}
            data-testid="metallisation-forecast-eta"
          >
            {eta != null ? `ETA below target: ~${eta} min` : 'No ETA breach predicted'}
          </div>
        </div>
        {/* Sparkline */}
        <div className="mt-3 h-14">
          {sparkData.length > 1 && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                <ReferenceLine y={target} stroke="hsl(var(--status-drift))" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="v" stroke="hsl(var(--primary))" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default MetallisationForecast;
