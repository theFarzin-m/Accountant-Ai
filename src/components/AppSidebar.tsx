import { Activity, ArrowLeftRight, CalendarDays, LayoutDashboard, Settings, Users, Wallet } from 'lucide-react';
import type { Page } from '../config/ledger';
import { pageNames } from '../config/ledger';
const navigation = [ ['dashboard', LayoutDashboard], ['transactions', ArrowLeftRight], ['people', Users], ['accounts', Wallet], ['calendar', CalendarDays], ['reports', Activity], ['settings', Settings] ] as const;
export default function AppSidebar({ page, onNavigate }: { page: Page; onNavigate: (page: Page) => void }) {
  return <aside className="sidebar"><div className="brand"><span className="brand-mark">د</span><div><b>دفتر حساب</b><small>مدیریت مالی شخصی</small></div></div><div className="nav-caption">منوی اصلی</div><nav>{navigation.map(([id, Icon]) => <button key={id} className={page === id ? 'nav-item active' : 'nav-item'} onClick={() => onNavigate(id)}><Icon /><span>{pageNames[id]}</span></button>)}</nav><div className="side-bottom">
      <img className="creator-logo" src="/logo-farzin.webp" alt="لوگوی خدمات کامپیوتری فرزین" />
      <span className="creator-credit">ساخته‌شده توسط</span>
      <strong className="creator-name">خدمات کامپیوتری فرزین</strong>
      <span className="app-version">نسخه ۲.۰ · همگام‌سازی ابری</span>
    </div></aside>;
}
