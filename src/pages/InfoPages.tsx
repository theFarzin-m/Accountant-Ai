import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Account, Person, Transaction, TransactionPayment, TransactionType } from '../types';
import { money } from '../lib/format';
import { currentJalaliMonth, jalaliMonthDays, jalaliMonthLabel, shiftJalaliMonth } from '../lib/jalali';
import { todayJalali } from '../lib/format';
import StatCard from '../components/StatCard';

export function CalendarPage({ transactions, accounts, payments }: { transactions: Transaction[]; accounts: Account[]; payments: TransactionPayment[] }) {
  const today = todayJalali();
  const initial = currentJalaliMonth();
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [selectedDate, setSelectedDate] = useState(today);
  const days = useMemo(() => jalaliMonthDays(year, month), [year, month]);
  const firstOffset = days[0]?.weekday ?? 0;
  const cells = [...Array(firstOffset).fill(null), ...days];
  const selectedTransactions = transactions.filter(transaction => transaction.date === selectedDate);
  const go = (amount: number) => {
    const next = shiftJalaliMonth(year, month, amount);
    setYear(next.year);
    setMonth(next.month);
    setSelectedDate(`${next.year}/${String(next.month).padStart(2, '0')}/01`);
  };
  const weekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

  return <section className="panel calendar-panel">
    <div className="calendar-heading"><div><h2>تقویم مالی</h2><p className="muted">برای مشاهده تراکنش‌های هر روز، روی تاریخ موردنظر کلیک کن.</p></div><div className="calendar-month-nav">
      <button className="icon-button" onClick={() => go(-1)} aria-label="ماه قبل"><ChevronRight /></button>
      <strong>{jalaliMonthLabel(year, month)}</strong>
      <button className="icon-button" onClick={() => go(1)} aria-label="ماه بعد"><ChevronLeft /></button>
    </div></div>
    <div className="calendar-grid">
      {weekdays.map(day => <div className="calendar-weekday" key={day}>{day}</div>)}
      {cells.map((day, index) => {
        if (!day) return <div className="calendar-cell empty" key={`empty-${index}`} />;
        const dayTransactions = transactions.filter(transaction => transaction.date === day.date);
        const income = dayTransactions.filter(transaction => transaction.type === 'income').reduce((sum, item) => sum + item.amount, 0);
        const expense = dayTransactions.filter(transaction => transaction.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
        const selected = selectedDate === day.date;
        return <button type="button" className={`calendar-cell calendar-day${dayTransactions.length ? ' has-events' : ''}${selected ? ' selected' : ''}`} key={day.date} onClick={() => setSelectedDate(day.date)} aria-pressed={selected} aria-label={`${day.date}، ${dayTransactions.length} تراکنش`}>
          <b>{day.day.toLocaleString('fa-IR')}</b>
          {dayTransactions.length > 0 && <><small>{dayTransactions.length.toLocaleString('fa-IR')} تراکنش</small>{income > 0 && <em className="green">+{money(income)}</em>}{expense > 0 && <em className="red">−{money(expense)}</em>}</>}
        </button>;
      })}
    </div>
    <div className="calendar-selected-heading"><h3>تراکنش‌های {selectedDate}</h3><span>{selectedTransactions.length.toLocaleString('fa-IR')} مورد</span></div>
    {selectedTransactions.length ? <div className="calendar-transactions">{selectedTransactions.map(transaction => {
      const transactionPayments = payments.filter(payment => payment.transaction_id === transaction.id);
      const accountNames = [...new Set(transactionPayments.map(payment => accounts.find(account => account.id === payment.account_id)?.name).filter(Boolean))];
      const paidAmount = transactionPayments.reduce((sum, payment) => sum + Number(payment.amount), 0);
      return <article className="calendar-transaction" key={transaction.id}>
        <div className={`calendar-transaction-icon ${transaction.type}`} aria-hidden="true">{transaction.type === 'income' ? '↓' : '↑'}</div>
        <div className="calendar-transaction-info"><div className="calendar-transaction-title"><b>{transaction.title}</b><span className={`calendar-type-pill ${transaction.type}`}>{transaction.type === 'income' ? 'درآمد' : 'هزینه'}</span></div><div className="calendar-transaction-meta"><span>{transaction.category}</span>{accountNames.length > 0 && <span>{accountNames.join('، ')}</span>}<span>{transaction.is_paid === false ? `پرداخت‌شده: ${money(paidAmount)}` : 'تسویه‌شده'}</span></div></div>
        <strong className={`calendar-transaction-amount ${transaction.type}`}>{transaction.type === 'income' ? '+' : '−'}{money(transaction.amount)}</strong>
      </article>;
    })}</div> : <p className="muted calendar-empty-day">برای این روز تراکنشی ثبت نشده است.</p>}
  </section>;
}

export function ReportsPage({ transactions }: { transactions: Transaction[] }) {
  const today = todayJalali();
  const currentYear = today.slice(0, 4);
  const [fromDraft, setFromDraft] = useState(`${currentYear}/01/01`);
  const [toDraft, setToDraft] = useState(today);
  const [dateRange, setDateRange] = useState({ from: `${currentYear}/01/01`, to: today });
  const [rangeError, setRangeError] = useState('');
  const filtered = useMemo(() => transactions.filter(transaction => transaction.date >= dateRange.from && transaction.date <= dateRange.to), [transactions, dateRange]);
  const income = filtered.filter(transaction => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0);
  const expense = filtered.filter(transaction => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0);
  const categories = useMemo(() => {
    const totals = new Map<string, { income: number; expense: number }>();
    filtered.forEach(transaction => {
      const current = totals.get(transaction.category) ?? { income: 0, expense: 0 };
      current[transaction.type] += transaction.amount;
      totals.set(transaction.category, current);
    });
    return [...totals.entries()].sort((a, b) => (b[1].income + b[1].expense) - (a[1].income + a[1].expense));
  }, [filtered]);
  const applyRange = () => {
    const normalizeDate = (value: string) => value.replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))).replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[-.]/g, '/').trim();
    const from = normalizeDate(fromDraft);
    const to = normalizeDate(toDraft);
    const valid = /^\d{4}\/\d{2}\/\d{2}$/;
    if (!valid.test(from) || !valid.test(to)) { setRangeError('تاریخ را با قالب سال/ماه/روز وارد کن؛ مثلاً ۱۴۰۵/۰۱/۰۱.'); return; }
    if (from > to) { setRangeError('تاریخ شروع نباید بعد از تاریخ پایان باشد.'); return; }
    setFromDraft(from);
    setToDraft(to);
    setRangeError('');
    setDateRange({ from, to });
  };
  return <section className="reports-page">
    <div className="reports-toolbar">
      <h2>گزارش‌های مالی</h2>
      <div className="report-date-controls">
        <label>از تاریخ<input dir="ltr" value={fromDraft} onChange={event => setFromDraft(event.target.value)} placeholder="۱۴۰۵/۰۱/۰۱" inputMode="numeric" /></label>
        <label>تا تاریخ<input dir="ltr" value={toDraft} onChange={event => setToDraft(event.target.value)} placeholder="۱۴۰۵/۱۲/۲۹" inputMode="numeric" /></label>
        <button className="secondary" onClick={applyRange}>اعمال</button>
      </div>
    </div>
    {rangeError && <p className="report-error">{rangeError}</p>}
    <div className="stats-grid report-stats">
      <StatCard label="درآمد" value={money(income)} tone="green" />
      <StatCard label="هزینه" value={money(expense)} tone="red" />
      <StatCard label="مانده عملیاتی" value={money(income - expense)} />
      <StatCard label="تعداد تراکنش" value={filtered.length.toLocaleString('fa-IR')} />
    </div>
    <div className="panel report-category-panel"><h2>بر اساس دسته‌بندی</h2>
      <div className="table-wrap"><table className="report-category-table"><thead><tr><th>دسته‌بندی</th><th>درآمد</th><th>هزینه</th></tr></thead><tbody>
        {categories.length ? categories.map(([category, totals]) => <tr key={category}><td data-label="دسته‌بندی">{category}</td><td data-label="درآمد" className="green">{money(totals.income)}</td><td data-label="هزینه" className="red">{money(totals.expense)}</td></tr>) : <tr><td colSpan={3} className="muted report-no-data">در این بازه تراکنشی ثبت نشده است.</td></tr>}
      </tbody></table></div>
    </div>
  </section>;
}
type CategoryMap = Record<TransactionType, string[]>;
type BackupData = { exportedAt: string; transactions: Transaction[]; accounts: Account[]; people: Person[] };
const downloadFile = (content: string, filename: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  URL.revokeObjectURL(url);
};
const csvCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export function SettingsPage({ theme, onToggleTheme, connected, categories, onCategoriesChange, backupData, onClearData }: {
  theme: 'light' | 'dark'; onToggleTheme: () => void; connected: boolean;
  categories: CategoryMap; onCategoriesChange: (next: CategoryMap) => void; backupData: BackupData; onClearData: () => Promise<boolean>;
}) {
  const [newCategory, setNewCategory] = useState('');
  const [categoryType, setCategoryType] = useState<TransactionType>('expense');
  const [editingCategory, setEditingCategory] = useState<{ type: TransactionType; oldName: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [clearing, setClearing] = useState(false);
  const addCategory = () => { const value = newCategory.trim(); if (!value || categories[categoryType].includes(value)) return; onCategoriesChange({ ...categories, [categoryType]: [...categories[categoryType], value] }); setNewCategory(''); };
  const saveCategory = () => { if (!editingCategory || !editValue.trim()) return; const list = categories[editingCategory.type].map(item => item === editingCategory.oldName ? editValue.trim() : item); if (new Set(list).size !== list.length) return; onCategoriesChange({ ...categories, [editingCategory.type]: list }); setEditingCategory(null); };
  const removeCategory = (type: TransactionType, value: string) => { if (categories[type].length <= 1) return; if (confirm(`دسته‌بندی «${value}» حذف شود؟ تراکنش‌های قبلی با همین نام باقی می‌مانند.`)) onCategoriesChange({ ...categories, [type]: categories[type].filter(item => item !== value) }); };
  const exportBackup = () => downloadFile(JSON.stringify(backupData, null, 2), `daftar-hesab-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json;charset=utf-8');
  const exportTransactions = () => { const rows = [['تاریخ', 'عنوان', 'نوع', 'دسته‌بندی', 'مبلغ', 'حساب', 'شخص', 'وضعیت پرداخت', 'توضیحات'], ...backupData.transactions.map(t => [t.date, t.title, t.type === 'income' ? 'درآمد' : 'هزینه', t.category, t.amount, backupData.accounts.find(a => a.id === t.account_id)?.name ?? '', backupData.people.find(p => p.id === t.person_id)?.name ?? '', t.is_paid === false ? 'پرداخت نشده' : 'پرداخت شده', t.note ?? ''])]; downloadFile('\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n'), `transactions-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8'); };
  return <section className="settings-layout">
    <div className="panel settings-section"><div className="settings-section-heading"><div><h2>ظاهر برنامه</h2><p className="muted">انتخاب حالت نمایش دفتر حساب</p></div></div>
      <div className="setting-row"><div><b>حالت شب</b><small>برای محیط کم‌نور، پس‌زمینه تیره و خواناتر</small></div><button type="button" className={theme === 'dark' ? 'theme-switch active' : 'theme-switch'} onClick={onToggleTheme} aria-pressed={theme === 'dark'}><span />{theme === 'dark' ? 'فعال' : 'غیرفعال'}</button></div>
    </div>
    <div className="panel settings-section"><h2>اتصال و امنیت</h2><div className="setting-row"><div><b>وضعیت اتصال</b><small>ذخیره اطلاعات در پایگاه داده ابری Supabase</small></div><span className={connected ? 'status-pill connected' : 'status-pill'}>{connected ? 'متصل' : 'تنظیم نشده'}</span></div><p className="settings-note">کلید محرمانه service_role نباید در کد مرورگر یا متغیرهای دارای پیشوند VITE قرار بگیرد.</p></div>
    <div className="panel settings-section"><h2>مدیریت دسته‌بندی‌ها</h2><p className="muted settings-description">دسته‌بندی‌های جدید برای تراکنش‌های بعدی در دسترس خواهند بود. تغییر نام، تراکنش‌های قبلی را تغییر نمی‌دهد.</p>
      <div className="category-manager"><div className="category-add"><select value={categoryType} onChange={event => setCategoryType(event.target.value as TransactionType)}><option value="expense">هزینه</option><option value="income">درآمد</option></select><input value={newCategory} onChange={event => setNewCategory(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') addCategory(); }} placeholder="نام دسته‌بندی جدید"/><button className="primary" onClick={addCategory} disabled={!newCategory.trim()}><Plus size={15}/> افزودن</button></div>
      <div className="category-columns">{(['income', 'expense'] as const).map(type => <div className="category-group" key={type}><h3>{type === 'income' ? 'دسته‌بندی درآمد' : 'دسته‌بندی هزینه'}</h3>{categories[type].map(item => <div className="category-item" key={item}>{editingCategory?.type === type && editingCategory.oldName === item ? <><input value={editValue} onChange={event => setEditValue(event.target.value)}/><button className="primary small-action" onClick={saveCategory}>ذخیره</button><button className="secondary small-action" onClick={() => setEditingCategory(null)}>لغو</button></> : <><span>{item}</span><button className="icon-button" aria-label="ویرایش دسته‌بندی" onClick={() => { setEditingCategory({ type, oldName: item }); setEditValue(item); }}><Pencil size={15}/></button><button className="icon-button danger-icon" aria-label="حذف دسته‌بندی" disabled={categories[type].length <= 1} onClick={() => removeCategory(type, item)}><Trash2 size={15}/></button></>}</div>)}</div>)}</div></div>
    </div>
    <div className="panel settings-section"><h2>پشتیبان‌گیری و خروجی اطلاعات</h2><p className="muted settings-description">نسخه پشتیبان JSON شامل تراکنش‌ها، حساب‌ها و مشتری‌هاست. فایل CSV را می‌توانی در Excel باز کنی.</p><div className="backup-actions"><button className="primary" onClick={exportBackup}><Download size={16}/> دریافت نسخه پشتیبان JSON</button><button className="secondary" onClick={exportTransactions}><Download size={16}/> خروجی تراکنش‌ها (CSV)</button></div><p className="settings-note">این بخش فقط خروجی می‌گیرد و اطلاعات را بازیابی یا در پایگاه داده جایگزین نمی‌کند. فایل پشتیبان را در محل امن نگهداری کن.</p></div>
    <div className="panel settings-section danger-zone"><h2>حذف اطلاعات مالی</h2><p className="muted settings-description">تمام تراکنش‌ها، پرداخت‌ها، انتقال‌ها، اشخاص و حساب‌های ذخیره‌شده در حساب کاربری حذف می‌شوند. این عملیات برگشت‌پذیر نیست؛ قبل از ادامه نسخه پشتیبان بگیر.</p><button type="button" className="danger-button" onClick={() => { setConfirmationText(''); setShowClearConfirm(true); }}><Trash2 size={16}/> پاک کردن اطلاعات</button></div>
    {showClearConfirm && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !clearing) setShowClearConfirm(false); }}><section className="modal clear-data-modal" role="alertdialog" aria-modal="true" aria-labelledby="clear-data-title"><div className="modal-head"><h2 id="clear-data-title"><AlertTriangle size={19}/> تأیید حذف اطلاعات</h2><button type="button" className="icon-button" disabled={clearing} onClick={() => setShowClearConfirm(false)} aria-label="بستن"><X size={18}/></button></div><p>این کار همه اطلاعات مالی حساب کاربری را برای همیشه پاک می‌کند؛ شامل تراکنش‌ها، پرداخت‌ها، انتقال‌ها، اشخاص و حساب‌ها.</p><p><b>برای فعال شدن دکمه حذف، عبارت «حذف اطلاعات» را وارد کن.</b></p><input value={confirmationText} onChange={event => setConfirmationText(event.target.value)} placeholder="حذف اطلاعات" aria-label="عبارت تأیید حذف" disabled={clearing}/><div className="modal-actions"><button type="button" className="secondary" disabled={clearing} onClick={() => setShowClearConfirm(false)}>انصراف</button><button type="button" className="danger-button" disabled={confirmationText.trim() !== 'حذف اطلاعات' || clearing} onClick={async () => { setClearing(true); const success = await onClearData(); setClearing(false); if (success) setShowClearConfirm(false); }}>{clearing ? 'در حال پاک‌سازی…' : 'بله، همه اطلاعات پاک شود'}</button></div></section></div>}
    <div className="panel settings-section"><h2>چه چیزهایی قرار است اینجا باشد؟</h2><p className="muted settings-description">بازیابی نسخه پشتیبان، تنظیم واحد پول و امکانات پیشرفته‌تر در مراحل بعدی قابل اضافه شدن هستند.</p></div>
  </section>;
}
