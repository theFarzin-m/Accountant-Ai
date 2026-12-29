import type { ReactNode } from 'react';

type StatCardProps = {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: string;
};

export default function StatCard({ label, value, icon, tone = '' }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-label">
        {label}
        {icon && <span>{icon}</span>}
      </div>
      <strong className={tone}>{value}</strong>
      <small>بر اساس اطلاعات ثبت‌شده</small>
    </div>
  );
}
