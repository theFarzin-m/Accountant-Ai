import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import type { Account, Person, Transaction } from '../types';
import TransactionTable from '../components/TransactionTable';

const normalizeDate = (value: string) => value
  .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
  .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
  .replaceAll('-', '/');

type Props = {
  rows: Transaction[];
  people: Person[];
  accounts: Account[];
  query: string;
  onQueryChange: (value: string) => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
};

export default function TransactionsPage({ rows, people, accounts, query, onQueryChange, onEdit, onDelete }: Props) {
  const [type, setType] = useState('all');
  const [accountId, setAccountId] = useState('all');
  const [personId, setPersonId] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(() => [...new Set(rows.map(row => row.category))].sort(), [rows]);
  const filtered = useMemo(() => rows.filter(row => {
    const searchText = [row.title, row.category, row.note ?? '', people.find(person => person.id === row.person_id)?.name ?? '', accounts.find(account => account.id === row.account_id)?.name ?? ''].join(' ').toLocaleLowerCase();
    return searchText.includes(query.toLocaleLowerCase())
      && (type === 'all' || row.type === type)
      && (accountId === 'all' || row.account_id === accountId)
      && (personId === 'all' || row.person_id === personId)
      && (category === 'all' || row.category === category)
      && (!fromDate || row.date >= normalizeDate(fromDate))
      && (!toDate || row.date <= normalizeDate(toDate));
  }), [rows, people, accounts, query, type, accountId, personId, category, fromDate, toDate]);

  const clearFilters = () => { setType('all'); setAccountId('all'); setPersonId('all'); setCategory('all'); setFromDate(''); setToDate(''); onQueryChange(''); };

  return <section className="panel">
    <div className="section-head"><h2>همه تراکنش‌ها</h2><div className="search-box"><Search size={17} /><input value={query} onChange={event => onQueryChange(event.target.value)} placeholder="جست‌وجو در تراکنش‌ها" /></div></div>
    <details className="filter-panel">
      <summary className="filter-panel-toggle">
        <span className="filter-toggle-title"><SlidersHorizontal size={17} /> فیلتر و مرتب‌سازی</span>
        <span className="filter-toggle-meta">{[type !== 'all', accountId !== 'all', personId !== 'all', category !== 'all', !!fromDate, !!toDate].filter(Boolean).length.toLocaleString('fa-IR')} فیلتر فعال <ChevronDown size={16} /></span>
      </summary>
      <div className="transaction-filters">
        <label>نوع تراکنش<select value={type} onChange={event => setType(event.target.value)}><option value="all">همه انواع</option><option value="income">درآمد</option><option value="expense">هزینه</option></select></label>
        <label>حساب بانکی<select value={accountId} onChange={event => setAccountId(event.target.value)}><option value="all">همه حساب‌ها</option>{accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
        <label>مشتری<select value={personId} onChange={event => setPersonId(event.target.value)}><option value="all">همه مشتری‌ها</option>{people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label>دسته‌بندی<select value={category} onChange={event => setCategory(event.target.value)}><option value="all">همه دسته‌ها</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>از تاریخ<input type="text" inputMode="numeric" placeholder="۱۴۰۵/۰۱/۰۱" value={fromDate} onChange={event => setFromDate(event.target.value)} /></label>
        <label>تا تاریخ<input type="text" inputMode="numeric" placeholder="۱۴۰۵/۱۲/۲۹" value={toDate} onChange={event => setToDate(event.target.value)} /></label>
        <div className="filter-actions"><span>{filtered.length.toLocaleString('fa-IR')} نتیجه از {rows.length.toLocaleString('fa-IR')}</span><button type="button" className="text-button clear-filters" onClick={clearFilters}><X size={15} /> پاک کردن فیلترها</button></div>
      </div>
    </details>
    <div className="filter-result">نمایش {filtered.length.toLocaleString('fa-IR')} تراکنش</div>
    <TransactionTable rows={filtered} people={people} accounts={accounts} onEdit={onEdit} onDelete={onDelete} />
  </section>;
}
