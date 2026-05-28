import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Activity, BrainCircuit, Clock,
  FlaskConical, Upload, ShieldCheck, Siren, HelpCircle, BookOpen
} from 'lucide-react';
import { getCurrent } from '@/lib/api';
import { statusMeta } from '@/lib/format';

const NAV = [
  { to: '/',             label: 'Dashboard',     icon: LayoutDashboard, testid: 'sidebar-nav-dashboard' },
  { to: '/live',         label: 'Live Process',  icon: Activity,        testid: 'sidebar-nav-live' },
  { to: '/intelligence', label: 'Intelligence',  icon: BrainCircuit,    testid: 'sidebar-nav-intelligence' },
  { to: '/shifts',       label: 'Shifts',        icon: Clock,           testid: 'sidebar-nav-shifts' },
  { to: '/simulate',     label: 'Simulation',    icon: FlaskConical,    testid: 'sidebar-nav-simulate' },
  { to: '/upload',       label: 'CSV Analysis',  icon: Upload,          testid: 'sidebar-nav-upload' },
  { to: '/help',         label: 'Help',          icon: BookOpen,        testid: 'sidebar-nav-help' },
];

const Sidebar = ({ status, alertsCount }) => {
  const meta = statusMeta(status);
  return (
    <aside
      data-testid="app-sidebar"
      className="hidden lg:flex w-[260px] shrink-0 h-screen sticky top-0 flex-col border-r border-border bg-white"
    >
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[hsl(var(--primary))] text-white flex items-center justify-center">
            <ShieldCheck size={18} strokeWidth={2}/>
          </div>
          <div>
            <div className="font-display text-base font-semibold leading-tight">ProcessPilot</div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">AI · DRI Kiln</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(({ to, label, icon: Icon, testid }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            data-testid={testid}
            className={({ isActive }) =>
              `group flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-[hsl(var(--secondary))] text-foreground font-medium'
                  : 'text-muted-foreground hover:bg-[hsl(var(--muted))] hover:text-foreground'
              }`
            }
          >
            <Icon size={17} strokeWidth={1.75} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border">
        <div
          data-testid="sidebar-status-badge"
          className="rounded-xl p-3 border border-border bg-white"
          style={{ borderLeftColor: `hsl(var(--${meta.color}))`, borderLeftWidth: 3 }}
        >
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Plant Status</div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold" style={{ color: `hsl(var(--${meta.color}))` }}>{meta.label}</span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Siren size={13}/> {alertsCount}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};

const TopBar = ({ lastUpdated, status }) => {
  const meta = statusMeta(status);
  return (
    <div
      data-testid="app-topbar"
      className="sticky top-0 z-30 backdrop-blur bg-white/85 border-b border-border"
    >
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-14">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium"
            style={{ backgroundColor: `hsl(var(--${meta.bg}))`, color: `hsl(var(--${meta.color}))` }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: `hsl(var(--${meta.color}))` }}
            />
            {meta.label.toUpperCase()}
          </span>
          <span className="text-xs text-muted-foreground hidden md:inline">
            Single-plant DRI kiln · polling every 3s
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <button
            data-testid="open-welcome-tour"
            onClick={() => window.__openWelcomeTour?.()}
            className="hidden sm:flex items-center gap-1 hover:text-foreground transition-colors"
            title="Replay the welcome tour"
          >
            <HelpCircle size={14}/> Tour
          </button>
          <span
            data-testid="live-process-refresh-indicator"
            className="pp-live-dot font-mono"
          >LIVE</span>
          <span className="hidden sm:inline">Last updated</span>
          <span className="font-mono" data-testid="app-last-updated">{lastUpdated || '—'}</span>
        </div>
      </div>
    </div>
  );
};

const MobileNav = () => {
  const loc = useLocation();
  return (
    <div className="lg:hidden border-b border-border bg-white">
      <div className="flex overflow-x-auto gap-1 px-2 py-2">
        {NAV.map(({ to, label, icon: Icon }) => {
          const active = (to === '/' && loc.pathname === '/') || (to !== '/' && loc.pathname.startsWith(to));
          return (
            <NavLink
              key={to}
              to={to}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs whitespace-nowrap ${
                active ? 'bg-[hsl(var(--secondary))] text-foreground font-medium' : 'text-muted-foreground'
              }`}
            >
              <Icon size={14}/>{label}
            </NavLink>
          );
        })}
      </div>
    </div>
  );
};

const AppShell = ({ children }) => {
  const [status, setStatus] = useState('STABLE');
  const [alertsCount, setAlertsCount] = useState(0);
  const [lastUpdated, setLastUpdated] = useState('');

  useEffect(() => {
    let cancel = false;
    const tick = async () => {
      try {
        const data = await getCurrent();
        if (cancel) return;
        setStatus(data?.analysis?.status || 'WARMING_UP');
        setAlertsCount((data?.alerts || []).length);
        if (data?.snapshot?.ts) {
          const d = new Date(data.snapshot.ts);
          setLastUpdated(d.toLocaleTimeString('en-US', { hour12: false }));
        }
      } catch (_e) { /* ignore */ }
    };
    tick();
    const id = setInterval(tick, 4000);
    return () => { cancel = true; clearInterval(id); };
  }, []);

  return (
    <div className="flex min-h-screen">
      <Sidebar status={status} alertsCount={alertsCount} />
      <main className="flex-1 min-w-0 flex flex-col">
        <TopBar lastUpdated={lastUpdated} status={status} />
        <MobileNav />
        <div className="flex-1">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </div>
        <footer className="px-4 sm:px-6 lg:px-8 py-4 text-[11px] text-muted-foreground border-t border-border">
          ProcessPilot AI · Industrial Process Stability Intelligence · Single-Plant DRI Kiln (MVP)
        </footer>
      </main>
    </div>
  );
};

export default AppShell;
