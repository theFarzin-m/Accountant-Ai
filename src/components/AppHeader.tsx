import { Cloud, CloudOff, LogOut, Moon, Plus, Sun } from 'lucide-react';
import type { Page } from '../config/ledger';
import { pageNames } from '../config/ledger';

type Props = {
  page: Page;
  connected: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAdd: () => void;
  onSignOut: () => void;
  lastActivityAt: string | null;
};

export default function AppHeader({
  page,
  connected,
  theme,
  onToggleTheme,
  onAdd,
  onSignOut,
  lastActivityAt,
}: Props) {
  const formattedActivity = lastActivityAt
    ? new Intl.DateTimeFormat('fa-IR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(lastActivityAt))
    : 'هنوز تغییری ثبت نشده';

  return (
    <header className="topbar">
      <div>
        <div className="eyebrow">دفتر مالی شخصی شما</div>
        <h1>{pageNames[page]}</h1>
        <div
          className="last-activity"
          title="زمان آخرین تغییر ثبت‌شده در اطلاعات مالی"
        >
          آخرین تغییر اطلاعات: <strong>{formattedActivity}</strong>
        </div>
      </div>
      <div className="top-actions">
        <span className="sync-state">
          {connected ? (
            <><Cloud size={16} /> متصل به فضای ابری</>
          ) : (
            <><CloudOff size={16} /> اتصال تنظیم نشده</>
          )}
        </span>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'فعال‌کردن حالت روشن' : 'فعال‌کردن حالت شب'}
          title={theme === 'dark' ? 'حالت روشن' : 'حالت شب'}
          type="button"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="secondary signout-button" onClick={onSignOut} type="button">
          <LogOut size={16} /> خروج
        </button>
        <button className="primary" onClick={onAdd} type="button">
          <Plus size={18} /> ثبت تراکنش
        </button>
      </div>
    </header>
  );
}
