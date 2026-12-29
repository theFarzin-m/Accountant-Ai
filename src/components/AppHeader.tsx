import { Cloud, CloudOff, LogOut, Plus } from 'lucide-react';
import type { Page } from '../config/ledger';
import { pageNames } from '../config/ledger';
export default function AppHeader({ page, connected, onAdd, onSignOut }: { page: Page; connected: boolean; onAdd: () => void; onSignOut: () => void }) {
  return <header className="topbar"><div><div className="eyebrow">دفتر مالی شخصی شما</div><h1>{pageNames[page]}</h1></div><div className="top-actions"><span className="sync-state">{connected ? <><Cloud size={16} /> متصل به فضای ابری</> : <><CloudOff size={16} /> اتصال تنظیم نشده</>}</span><button className="secondary signout-button" onClick={onSignOut}><LogOut size={16} /> خروج</button><button className="primary" onClick={onAdd}><Plus size={18} /> ثبت تراکنش</button></div></header>;
}
