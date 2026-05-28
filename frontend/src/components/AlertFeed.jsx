import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import { sevMeta } from '@/lib/format';
import { Bell } from 'lucide-react';

const AlertFeed = ({ alerts = [], title = 'Active alerts', maxHeight = '380px' }) => {
  return (
    <Card data-testid="active-alerts-feed" className="bg-white h-full">
      <CardHeader className="py-4 px-5">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold tracking-wide">
          <Bell size={16} className="text-muted-foreground"/>
          {title}
          <span className="text-xs text-muted-foreground font-mono ml-auto">{alerts.length}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea style={{ height: maxHeight }} className="px-2">
          {alerts.length === 0 ? (
            <div className="px-4 py-8 text-sm text-muted-foreground text-center">
              No active alerts. Process behaving normally.
            </div>
          ) : (
            <ul className="pb-3">
              <AnimatePresence initial={false}>
                {alerts.map((a, i) => {
                  const sm = sevMeta(a.severity);
                  return (
                    <motion.li
                      key={`${a.title}-${i}`}
                      data-testid="active-alert-row"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="px-3 py-2.5 rounded-md hover:bg-[hsl(var(--muted))]/60 transition-colors"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-1.5 inline-block w-2 h-2 rounded-full shrink-0"
                          style={{ background: sm.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium leading-snug truncate">{a.title}</div>
                          <div className="text-xs text-muted-foreground font-mono mt-0.5">{a.detail}</div>
                          {a.variable && (
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1">{a.variable}</div>
                          )}
                        </div>
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded"
                          style={{ background: sm.bg, color: sm.color }}
                        >
                          {sm.label}
                        </span>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default AlertFeed;
