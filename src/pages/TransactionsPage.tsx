import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Account, Person, Transaction, TransactionPayment } from '../types';
import TransactionTable from '../components/TransactionTable';

type Props = {
  rows: Transaction[];
  people: Person[];
  accounts: Account[];
  payments: TransactionPayment[];
  query: string;
  onQueryChange: (value: string) => void;
  onEdit: (t: Transaction) => void;
  onDelete: (id: string) => void;
};

type Filters = {
  accountId: string;
  personId: string;
  category: string;
  type: 'all' | 'income' | 'expense';
  dateFrom: string;
  dateTo: string;
};

const emptyFilters: Filters = {
  accountId: 'all', personId: 'all', category: 'all', type: 'all', dateFrom: '', dateTo: '',
};

function normalizeDate(value: string) {
  const digits = value
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  const parts = digits.trim().replace(/[-.]/g, '/').split('/').map(part => part.trim());
  if (parts.length !== 3 || parts.some(part => !/^\d+$/.test(part))) return '';
  return parts.map((part, index) => part.padStart(index === 0 ? 4 : 2, '0')).join('/');
}

export default function TransactionsPage({ rows, people, accounts, payments, query, onQueryChange, onEdit, onDelete }: Props) {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters(current => ({ ...current, [key]: value }));
  };

  const categories = useMemo(
    () => [...new Set(rows.map(transaction => transaction.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fa')),
    [rows],
  );

  const filteredRows = useMemo(() => {
    const from = normalizeDate(filters.dateFrom);
    const to = normalizeDate(filters.dateTo);
    return [...rows]
      .filter(transaction => {
        if (filters.accountId !== 'all') {
          const paymentAccounts = payments
            .filter(payment => payment.transaction_id === transaction.id)
            .map(payment => payment.account_id);
          const linkedAccounts = paymentAccounts.length
            ? paymentAccounts
            : (transaction.account_id ? [transaction.account_id] : []);
          if (!linkedAccounts.includes(filters.accountId)) return false;
        }
        if (filters.personId !== 'all' && transaction.person_id !== filters.personId) return false;
        if (filters.category !== 'all' && transaction.category !== filters.category) return false;
        if (filters.type !== 'all' && transaction.type !== filters.type) return false;
        const transactionDate = normalizeDate(transaction.date);
        if (from && (!transactionDate || transactionDate < from)) return false;
        if (to && (!transactionDate || transactionDate > to)) return false;
        return true;
      })
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  }, [rows, payments, filters]);

  const hasFilters = Object.entries(filters).some(([key, value]) => value !== emptyFilters[key as keyof Filters]) || query.trim().length > 0;
  const resetFilters = () => {
    setFilters(emptyFilters);
    onQueryChange('');
  };

  return <section className="panel transactions-page">
    <div className="section-head transactions-heading">
      <div><h2>همه تراکنش‌ها</h2><p className="muted">تراکنش‌ها را با حساب، مشتری، دسته‌بندی، نوع یا بازه تاریخ محدود کن.</p></div>
      <div className="search-box"><Search size={17} /><input value={query} onChange={e => onQueryChange(e.target.value)} placeholder="جست‌وجو در عنوان، توضیحات و مشتری" /></div>
    </div>

    <div className="transaction-filter-panel">
      <div className="transaction-filter-title"><span><SlidersHorizontal size={16} /> فیلتر تراکنش‌ها</span><small>می‌توانی چند فیلتر را هم‌زمان اعمال کنی.</small></div>
      <div className="transaction-filter-grid">
        <label>حساب
          <select value={filters.accountId} onChange={event => updateFilter('accountId', event.target.value)}>
            <option value="all">همه حساب‌ها</option>
            {accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
        </label>
        <label>مشتری / شخص
          <select value={filters.personId} onChange={event => updateFilter('personId', event.target.value)}>
            <option value="all">همه اشخاص</option>
            {people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>
        </label>
        <label>دسته‌بندی
          <select value={filters.category} onChange={event => updateFilter('category', event.target.value)}>
            <option value="all">همه دسته‌بندی‌ها</option>
            {categories.map(category => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <label>نوع تراکنش
          <select value={filters.type} onChange={event => updateFilter('type', event.target.value as Filters['type'])}>
            <option value="all">همه انواع</option>
            <option value="income">درآمد</option>
            <option value="expense">هزینه</option>
          </select>
        </label>
        <label>از تاریخ
          <input value={filters.dateFrom} onChange={event => updateFilter('dateFrom', event.target.value)} placeholder="مثلاً ۱۴۰۵/۰۱/۰۱" inputMode="numeric" />
        </label>
        <label>تا تاریخ
          <input value={filters.dateTo} onChange={event => updateFilter('dateTo', event.target.value)} placeholder="مثلاً ۱۴۰۵/۱۲/۲۹" inputMode="numeric" />
        </label>
      </div>
      <div className="transaction-filter-footer">
        <span className="transactions-result-count">نمایش {filteredRows.length.toLocaleString('fa-IR')} از {rows.length.toLocaleString('fa-IR')} تراکنش</span>
        {hasFilters && <button type="button" className="clear-filters" onClick={resetFilters}><X size={14} /> پاک کردن همه فیلترها</button>}
      </div>
    </div>

    <TransactionTable rows={filteredRows} people={people} accounts={accounts} payments={payments} onEdit={onEdit} onDelete={onDelete} />
  </section>;
}
