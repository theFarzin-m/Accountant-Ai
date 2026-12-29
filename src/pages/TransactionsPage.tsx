import { Search } from 'lucide-react';
import type { Account, Person, Transaction } from '../types';
import TransactionTable from '../components/TransactionTable';
export default function TransactionsPage({ rows, people, accounts, query, onQueryChange, onEdit, onDelete }: { rows: Transaction[]; people: Person[]; accounts: Account[]; query: string; onQueryChange: (value: string) => void; onEdit: (t: Transaction) => void; onDelete: (id: string) => void }) {
  return <section className="panel"><div className="section-head"><h2>همه تراکنش‌ها</h2><div className="search-box"><Search size={17} /><input value={query} onChange={e => onQueryChange(e.target.value)} placeholder="جست‌وجو در تراکنش‌ها" /></div></div><TransactionTable rows={rows} people={people} accounts={accounts} onEdit={onEdit} onDelete={onDelete} /></section>;
}
