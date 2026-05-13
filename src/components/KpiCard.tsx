import { useEffect, useState } from 'react';
import CountUp from 'react-countup';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface KpiCardProps {
  icon: ReactNode;
  value: number;
  label: string;
  trend?: string;
  trendUp?: boolean;
  bgColor: string;
  iconColor: string;
  index?: number;
}

export default function KpiCard({ icon, value, label, trend, trendUp = true, bgColor, iconColor, index = 0 }: KpiCardProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.3,
        delay: index * 0.08,
        ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
      }}
      className={cn(
        'bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-space-4 card-hover cursor-default',
      )}
    >
      <div className="flex items-start gap-space-3">
        <div
          className={cn(
            'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
            bgColor,
          )}
          style={{ color: iconColor }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-display text-[28px] font-bold text-text-primary dark:text-dark-text leading-tight">
            {mounted ? (
              <CountUp end={value} duration={0.8} separator="," />
            ) : (
              '0'
            )}
          </div>
          <div className="text-small text-text-muted mt-0.5">{label}</div>
          {trend && (
            <div className={cn(
              'text-xs mt-1 font-medium',
              trendUp ? 'text-[#22c55e]' : 'text-[#ef4444]',
            )}>
              {trend}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
