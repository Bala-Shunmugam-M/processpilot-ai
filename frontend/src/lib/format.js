// Formatting helpers (no external deps)

export const fmt = (v, digits = 2) => {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  if (typeof v !== 'number') return String(v);
  return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

export const fmtInt = (v) => {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return Math.round(Number(v)).toLocaleString('en-US');
};

export const fmtTime = (iso) => {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour12: false });
  } catch { return iso; }
};

export const statusMeta = (status) => {
  switch (status) {
    case 'STABLE':
      return { label: 'Stable', color: 'status-stable', bg: 'status-stable-bg', ring: 'status-stable' };
    case 'WARNING':
      return { label: 'Warning', color: 'status-warning', bg: 'status-warning-bg', ring: 'status-warning' };
    case 'DRIFT':
      return { label: 'Drift', color: 'status-drift', bg: 'status-drift-bg', ring: 'status-drift' };
    case 'HIGH_RISK':
      return { label: 'High Risk', color: 'status-highrisk', bg: 'status-highrisk-bg', ring: 'status-highrisk' };
    case 'WARMING_UP':
      return { label: 'Warming up', color: 'muted-foreground', bg: 'muted', ring: 'muted-foreground' };
    default:
      return { label: status || '—', color: 'muted-foreground', bg: 'muted', ring: 'muted-foreground' };
  }
};

export const sevMeta = (sev) => {
  switch ((sev || '').toLowerCase()) {
    case 'highrisk':
    case 'high_risk':
      return { color: 'hsl(var(--status-highrisk))', bg: 'hsl(var(--status-highrisk-bg))', label: 'High risk' };
    case 'drift':
      return { color: 'hsl(var(--status-drift))', bg: 'hsl(var(--status-drift-bg))', label: 'Drift' };
    case 'warning':
      return { color: 'hsl(var(--status-warning))', bg: 'hsl(var(--status-warning-bg))', label: 'Warning' };
    default:
      return { color: 'hsl(var(--muted-foreground))', bg: 'hsl(var(--muted))', label: 'Info' };
  }
};
