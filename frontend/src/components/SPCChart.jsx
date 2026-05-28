import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ReferenceArea,
} from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { fmt } from '@/lib/format';

const CustomTooltip = ({ active, payload, label, unit, mean, ucl, lcl }) => {
  if (!active || !payload || !payload.length) return null;
  const v = payload[0].value;
  const z = mean != null && (ucl - mean) > 0 ? ((v - mean) / ((ucl - mean) / 3)) : 0;
  return (
    <div className="rounded-lg border border-border bg-white p-3 shadow-sm text-xs">
      <div className="text-muted-foreground">t = <span className="font-mono">{label}</span> min</div>
      <div className="mt-1 font-mono tabular-nums text-foreground">
        Value: <span className="font-semibold">{fmt(v, 2)}</span> {unit}
      </div>
      <div className="mt-1 text-muted-foreground">
        Baseline (CL): <span className="font-mono">{fmt(mean, 2)}</span>
      </div>
      <div className="text-muted-foreground">
        UCL: <span className="font-mono">{fmt(ucl, 2)}</span> · LCL: <span className="font-mono">{fmt(lcl, 2)}</span>
      </div>
      <div className="text-muted-foreground">z-score: <span className="font-mono">{fmt(z, 2)}</span></div>
    </div>
  );
};

const dotRenderer = (ucl, lcl) => (props) => {
  const { cx, cy, value } = props;
  if (cx == null || cy == null || value == null) return null;
  const out = value > ucl || value < lcl;
  if (!out) return null;
  return (
    <circle cx={cx} cy={cy} r={4} fill="hsl(var(--status-highrisk))" stroke="#fff" strokeWidth={1.5} />
  );
};

const SPCChart = ({
  data = [],
  varKey = 'kiln_temp_reduction_c',
  label = '',
  unit = '',
  ucl = null,
  lcl = null,
  cl = null,
  height = 220,
  compact = false,
  testid = 'spc-chart',
}) => {
  const series = (data || []).map(d => ({ t_min: d.t_min, value: d[varKey] }));
  const last = series.length ? series[series.length - 1].value : null;
  const z = (cl != null && ucl != null && (ucl - cl) > 0) ? (last - cl) / ((ucl - cl) / 3) : 0;
  const zColor = Math.abs(z) > 3 ? 'hsl(var(--status-highrisk))'
    : Math.abs(z) > 2 ? 'hsl(var(--status-drift))'
    : Math.abs(z) > 1 ? 'hsl(var(--status-warning))'
    : 'hsl(var(--muted-foreground))';

  return (
    <Card data-testid={testid} className="bg-white h-full">
      <CardContent className={compact ? 'p-3' : 'p-4'}>
        <div className="flex items-baseline justify-between mb-2 gap-2">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground truncate">{label}</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base font-semibold">{fmt(last, 2)}</span>
              <span className="text-[11px] text-muted-foreground">{unit}</span>
            </div>
          </div>
          <div className="text-right text-[11px] text-muted-foreground">
            <div>z=<span className="font-mono" style={{ color: zColor }}>{fmt(z, 2)}</span></div>
            <div className="text-[10px]">CL <span className="font-mono">{fmt(cl, 2)}</span></div>
          </div>
        </div>
        <div style={{ width: '100%', height }}>
          {series.length > 1 ? (
            <ResponsiveContainer>
              <LineChart data={series} margin={{ top: 6, right: 8, bottom: 4, left: 4 }}>
                <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 6" />
                {ucl != null && lcl != null && cl != null && (
                  <ReferenceArea y1={cl - (ucl - cl) / 3} y2={cl + (ucl - cl) / 3} fill="hsla(213,94%,33%,0.04)" />
                )}
                <XAxis
                  dataKey="t_min"
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  content={<CustomTooltip unit={unit} mean={cl} ucl={ucl} lcl={lcl} />}
                  cursor={{ stroke: 'hsl(var(--border))', strokeDasharray: '4 4' }}
                />
                {ucl != null && <ReferenceLine y={ucl} stroke="hsl(var(--status-highrisk))" strokeDasharray="6 4" strokeWidth={1.25} />}
                {lcl != null && <ReferenceLine y={lcl} stroke="hsl(var(--status-highrisk))" strokeDasharray="6 4" strokeWidth={1.25} />}
                {cl  != null && <ReferenceLine y={cl}  stroke="hsl(var(--primary))"          strokeDasharray="2 6" strokeWidth={1} />}
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="hsl(var(--foreground))"
                  strokeWidth={2}
                  dot={dotRenderer(ucl, lcl)}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
              Warming up…
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default SPCChart;
