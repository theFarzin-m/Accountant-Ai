import { Plus, Wallet } from 'lucide-react';
import type { Account } from '../types';
import { money } from '../lib/format';
type Balance = Account & { balance: number };
export default function AccountsPage({ balances, name, onNameChange, onAdd }: { balances: Balance[]; name: string; onNameChange: (v: string) => void; onAdd: () => void }) {
  return <section className="panel"><h2>حساب‌ها و کیف پول‌ها</h2><div className="inline-form"><input value={name} onChange={e => onNameChange(e.target.value)} placeholder="نام حساب، مثلاً بانک ملت" /><button className="primary" onClick={onAdd}><Plus size={17} /> افزودن حساب</button></div><div className="cards-grid">{balances.map(a => <div className="mini-card" key={a.id}><Wallet /><b>{a.name}</b><strong>{money(a.balance)}</strong><small>موجودی اولیه: {money(a.initial_balance)}</small></div>)}</div></section>;
}
