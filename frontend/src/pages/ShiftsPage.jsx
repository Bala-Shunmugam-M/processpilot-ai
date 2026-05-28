import { useEffect, useState } from 'react';
import { getShifts } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import { fmt } from '@/lib/format';

const tintFor = (ratio) => {
  if (ratio == null) return 'hsl(var(--muted))';
  if (ratio < 1.1) return 'hsl(196 83% 92%)';
  if (ratio < 1.3) return 'hsl(45 96% 90%)';
  if (ratio < 1.6) return 'hsl(24 96% 90%)';
  return 'hsl(0 93% 92%)';
};

const ShiftsPage = () => {
  const [data, setData] = useState({ shifts: [] });

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const d = await getShifts();
        if (!cancelled) setData(d);
      } catch (_e) {}
    };
    tick();
    const id = setInterval(tick, 6000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const shifts = data?.shifts || [];
  const SPC_KEYS = shifts[0]?.variables ? Object.keys(shifts[0].variables) : [];

  return (
    <div className="space-y-6" data-testid="shifts-page">
      <div>
        <h1 className="font-display text-2xl font-semibold flex items-center gap-2">
          <Clock size={22}/> Shift Analytics
        </h1>
        <p className="text-sm text-muted-foreground">Consistency, variance and metallisation by shift (A 06–14, B 14–22, C 22–06)</p>
      </div>

      {/* Shift summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
        {['A', 'B', 'C'].map(letter => {
          const s = shifts.find(x => x.shift === letter);
          const samples = s?.samples || 0;
          const consistency = s?.consistency_score ?? null;
          return (
            <Card key={letter} className="bg-white" data-testid={`shift-card-${letter}`}>
              <CardHeader className="py-4 px-5">
                <CardTitle className="flex items-baseline gap-2 text-sm font-semibold tracking-wide">
                  Shift {letter}
                  <span className="text-xs text-muted-foreground font-mono">{samples} samples</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Consistency score</div>
                  <div className="font-mono text-3xl font-semibold">{consistency != null ? fmt(consistency, 1) : '—'}</div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Metallisation · mean</div>
                    <div className="font-mono">{fmt(s?.metallisation_mean, 2)}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Below target</div>
                    <div className="font-mono">{fmt(s?.below_target_pct, 1)}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Avg variance ratio</div>
                    <div className="font-mono">{fmt(s?.avg_variance_ratio, 2)}×</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Met. min/max</div>
                    <div className="font-mono">{fmt(s?.metallisation_min, 2)} / {fmt(s?.metallisation_max, 2)}%</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Heatmap */}
      <Card data-testid="shift-variance-heatmap">
        <CardHeader className="py-4 px-5">
          <CardTitle className="text-sm font-semibold tracking-wide">Variance heatmap (ratio of shift std to baseline std)</CardTitle>
        </CardHeader>
        <CardContent className="p-5 pt-0 overflow-auto">
          {SPC_KEYS.length === 0 ? (
            <div className="text-sm text-muted-foreground">Collecting data…</div>
          ) : (
            <div className="min-w-[640px]">
              <div className="grid" style={{ gridTemplateColumns: `200px repeat(${SPC_KEYS.length}, minmax(80px, 1fr))` }}>
                <div></div>
                {SPC_KEYS.map(k => (
                  <div key={k} className="text-[10px] uppercase tracking-wider text-muted-foreground p-2 truncate" title={k}>
                    {k.replace(/_/g, ' ')}
                  </div>
                ))}
                {shifts.map(s => (
                  <div key={s.shift} className="contents">
                    <div className="py-2 px-2 text-sm font-medium">Shift {s.shift}</div>
                    {SPC_KEYS.map(k => {
                      const r = s?.variables?.[k]?.ratio;
                      return (
                        <div key={k}
                          className="p-2 text-xs font-mono text-foreground border border-border rounded m-0.5 text-center"
                          style={{ background: tintFor(r) }}
                          title={`${k}: ratio ${r}`}
                        >
                          {r != null ? fmt(r, 2) : '—'}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 mt-3 text-[10px] text-muted-foreground">
                <span>Stable</span>
                <span className="w-6 h-3 rounded" style={{ background: 'hsl(196 83% 92%)' }}/>
                <span className="w-6 h-3 rounded" style={{ background: 'hsl(45 96% 90%)' }}/>
                <span className="w-6 h-3 rounded" style={{ background: 'hsl(24 96% 90%)' }}/>
                <span className="w-6 h-3 rounded" style={{ background: 'hsl(0 93% 92%)' }}/>
                <span>High variance</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Insight strip */}
      {shifts.length === 3 && (
        <Card>
          <CardContent className="p-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground mr-2">Auto insight:</span>
            {(() => {
              const sorted = [...shifts].sort((a, b) => (b.consistency_score || 0) - (a.consistency_score || 0));
              return (
                <>
                  <Badge variant="outline">
                    Most consistent: Shift {sorted[0].shift} ({fmt(sorted[0].consistency_score, 1)})
                  </Badge>
                  <Badge variant="outline">
                    Highest variance: Shift {sorted[sorted.length - 1].shift} ({fmt(sorted[sorted.length - 1].consistency_score, 1)})
                  </Badge>
                </>
              );
            })()}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ShiftsPage;
