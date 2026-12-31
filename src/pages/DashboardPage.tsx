import { Activity, ArrowDownLeft, ArrowUpRight, CircleDollarSign, Wallet } from 'lucide-react';
import type { Account, Person, Transaction, TransactionPayment } from '../types';
import { money } from '../lib/format';
import StatCard from '../components/StatCard';
import TransactionTable from '../components/TransactionTable';

type Balance = Account & { balance: number };
type Props = { total: number; income: number; expense: number; transactions: Transaction[]; payments: TransactionPayment[]; people: Person[]; accounts: Account[]; balances: Balance[]; onEdit: (t: Transaction) => void; onDelete: (id: string) => void; onNavigate: (page: 'transactions' | 'accounts') => void };
export default function DashboardPage({ total, income, expense, transactions, payments, people, accounts, balances, onEdit, onDelete, onNavigate }: Props) {
  return <>
    <div className="stats-grid">
      <StatCard label="موجودی کل حساب‌ها" value={money(total)} icon={<CircleDollarSign />} />
      <StatCard label="درآمد این ماه" value={money(income)} icon={<ArrowDownLeft />} tone="green" />
      <StatCard label="هزینه این ماه" value={money(expense)} icon={<ArrowUpRight />} tone="red" />
      <StatCard label="تعداد تراکنش‌ها" value={String(transactions.length)} icon={<Activity />} />
    </div>
    <div className="content-grid">
      <section className="panel"><div className="section-head"><h2>تراکنش‌های اخیر</h2><button className="text-button" onClick={() => onNavigate('transactions')}>مشاهده همه</button></div><TransactionTable rows={transactions.slice(0, 7)} people={people} accounts={accounts} payments={payments} onEdit={onEdit} onDelete={onDelete} /></section>
      <section className="panel"><div className="section-head"><h2>حساب‌های من</h2><button className="text-button" onClick={() => onNavigate('accounts')}>مدیریت حساب‌ها</button></div>{balances.length ? balances.map(a => <div className="account-row" key={a.id}><span className="account-icon"><Wallet size={18} /></span><div><b>{a.name}</b><small>موجودی فعلی</small></div><strong>{money(a.balance)}</strong></div>) : <p className="muted">هنوز حسابی اضافه نشده است.</p>}</section>
    </div>
  </>;
}
