import { Card, CardContent } from '@/components/ui/card';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { fmt } from '@/lib/format';

const ProcessVariableCard = ({
  label, unit, value, mean, z, history = [],
}) => {
  const zAbs = Math.abs(Number(z) || 0);
  const isBreach = zAbs > 3;
  const isDrift = zAbs > 2 && !isBreach;
  const isWarn = zAbs > 1 && !isDrift && !isBreach;

  const stroke = isBreach
    ? 'hsl(var(--status-highrisk))'
    : isDrift ? 'hsl(var(--status-drift))'
    : isWarn  ? 'hsl(var(--status-warning))'
    : 'hsl(var(--primary))';

  const zColor = stroke;
  const data = (history || []).slice(-30).map((h, i) => ({ i, v: h }));

  return (
    <Card data-testid="process-variable-card" className="bg-white">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground truncate">{label}</div>
            <div className="font-mono text-xl font-semibold mt-1" data-testid="process-variable-current-value">
              {fmt(value, 2)}
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              {unit} · baseline <span className="font-mono">{fmt(mean, 2)}</span>
            </div>
          </div>
          <div
            data-testid="process-variable-zscore"
            className="text-[10px] font-mono px-1.5 py-0.5 rounded border"
            style={{ color: zColor, borderColor: zColor + '40' }}
          >
            z={fmt(z, 2)}
          </div>
        </div>
        <div className="h-10 mt-2">
          {data.length > 1 && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <Line type="monotone" dataKey="v" stroke={stroke} dot={false} strokeWidth={1.75} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProcessVariableCard;
