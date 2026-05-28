import { Card, CardContent } from '@/components/ui/card';
import { statusMeta } from '@/lib/format';
import { ShieldCheck, TriangleAlert, Activity, Siren } from 'lucide-react';

const icons = {
  STABLE: ShieldCheck,
  WARNING: TriangleAlert,
  DRIFT: Activity,
  HIGH_RISK: Siren,
};

const StatusCard = ({ status, instability, signalsCount, lastUpdated, ruleChips = [] }) => {
  const meta = statusMeta(status);
  const Icon = icons[status] || Activity;
  return (
    <Card
      data-testid="process-stability-status-card"
      className="relative overflow-hidden bg-white"
      style={{ borderLeft: `4px solid hsl(var(--${meta.color}))` }}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Process Stability</div>
            <div className="mt-1 flex items-center gap-2">
              <Icon size={20} style={{ color: `hsl(var(--${meta.color}))` }} />
              <h2
                data-testid="process-stability-status-badge"
                className="font-display text-2xl md:text-3xl font-semibold"
                style={{ color: `hsl(var(--${meta.color}))` }}
              >
                {meta.label}
              </h2>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div
                className="text-xs px-2 py-1 rounded-full font-medium"
                style={{ background: `hsl(var(--${meta.bg}))`, color: `hsl(var(--${meta.color}))` }}
              >
                Instability Index:{' '}
                <span className="font-mono" data-testid="instability-index-value">
                  {Number(instability ?? 0).toFixed(1)}
                </span>
              </div>
              {typeof signalsCount === 'number' && (
                <div className="text-xs text-muted-foreground">
                  {signalsCount} signal{signalsCount === 1 ? '' : 's'} active
                </div>
              )}
            </div>
            {ruleChips.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ruleChips.slice(0, 6).map((r, i) => (
                  <span key={i} className="text-[10px] font-medium font-mono px-2 py-0.5 rounded-md border border-border bg-white text-muted-foreground">
                    {r}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Last update</div>
            <div
              data-testid="process-stability-last-updated"
              className="font-mono text-sm mt-1"
            >
              {lastUpdated || '—'}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StatusCard;
