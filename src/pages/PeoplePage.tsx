import { useMemo, useState } from 'react';
import { Check, History, Pencil, Plus, ReceiptText, X } from 'lucide-react';
import type { Person, Transaction, TransactionPayment } from '../types';
import { money } from '../lib/format';

type Props = {
  people: Person[]; transactions: Transaction[]; payments: TransactionPayment[]; name: string; phone: string; openingBalance: string; openingType: 'receivable' | 'payable';
  onNameChange: (value: string) => void; onPhoneChange: (value: string) => void; onOpeningBalanceChange: (value: string) => void;
  onOpeningTypeChange: (value: 'receivable' | 'payable') => void; onAdd: () => void;
  onUpdate: (id: string, name: string, phone: string, openingBalance: string, openingType: 'receivable' | 'payable') => Promise<void>; onSettlement: (transactionId: string) => void;
};

export default function PeoplePage({ people, transactions, payments, name, phone, openingBalance, openingType, onNameChange, onPhoneChange, onOpeningBalanceChange, onOpeningTypeChange, onAdd, onUpdate, onSettlement }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false); const [historyPersonId, setHistoryPersonId] = useState<string | null>(null); const [settlePersonId, setSettlePersonId] = useState<string | null>(null);
  const [editName, setEditName] = useState(''); const [editPhone, setEditPhone] = useState(''); const [editBalance, setEditBalance] = useState('0'); const [editType, setEditType] = useState<'receivable' | 'payable'>('receivable');
  const rows = useMemo(() => people.map(person => {
    const balance = Number(person.opening_balance || 0) + transactions.filter(t => t.person_id === person.id).reduce((sum, t) => { const paid = payments.filter(p => p.transaction_id === t.id).reduce((v,p) => v + Number(p.amount), 0); const remaining = Math.max(0, t.amount - paid); return sum + (t.type === 'income' ? remaining : -remaining); }, 0);
    return { person, balance };
  }), [people, transactions, payments]);
  const receivables = rows.reduce((sum, row) => sum + Math.max(0, row.balance), 0);
  const payables = rows.reduce((sum, row) => sum + Math.max(0, -row.balance), 0);
  const startEdit = (person: Person) => { setEditingId(person.id); setEditName(person.name); setEditPhone(person.phone ?? ''); setEditBalance(String(Math.abs(person.opening_balance || 0))); setEditType(person.opening_balance < 0 ? 'payable' : 'receivable'); };
  const saveEdit = async () => { if (!editingId || !editName.trim()) return; await onUpdate(editingId, editName, editPhone, editBalance, editType); setEditingId(null); };
  return <section className="entity-page people-page">
    <div className="entity-page-heading"><div><span className="eyebrow">دفتر مالی شخصی شما</span><h2>اشخاص و بدهی‌ها</h2></div><button className="primary" onClick={() => setShowAdd(value => !value)}><Plus size={16}/> افزودن شخص</button></div>
    <h3 className="entity-section-title">اشخاص و حساب‌های فی‌مابین</h3>
    <div className="entity-notice">برای هر شخص، طلب یا بدهی را ثبت کن. با ثبت دریافت یا پرداخت، مانده حساب شخص به‌روزرسانی می‌شود. «طلب از شخص» یعنی او به تو بدهکار است؛ «بدهی به شخص» یعنی تو باید به او پول بدهی.</div>
    <div className="people-summary-grid"><div className="entity-summary-card"><span>مجموع طلب از دیگران</span><strong className="green">{money(receivables)}</strong></div><div className="entity-summary-card"><span>مجموع بدهی به دیگران</span><strong className="red">{money(payables)}</strong></div></div>
    {showAdd && <div className="entity-add-person panel"><input id="new-person-name" value={name} onChange={e => onNameChange(e.target.value)} placeholder="نام شخص" aria-label="نام شخص"/><input type="tel" value={phone} onChange={e => onPhoneChange(e.target.value)} placeholder="شماره تماس (اختیاری)" aria-label="شماره تماس"/><input type="number" min="0" value={openingBalance} onChange={e => onOpeningBalanceChange(e.target.value)} placeholder="مانده اولیه (تومان)" aria-label="مانده اولیه"/><select value={openingType} onChange={e => onOpeningTypeChange(e.target.value as 'receivable' | 'payable')} aria-label="نوع مانده"><option value="receivable">طلب از شخص</option><option value="payable">بدهی به شخص</option></select><button className="primary" onClick={() => { onAdd(); setShowAdd(false); }} disabled={!name.trim()}><Plus size={16}/> افزودن شخص</button></div>}
    <div className="people-list">{rows.map(({ person, balance }) => <article className="person-card" key={person.id}>{editingId === person.id ? <div className="person-edit-form"><input value={editName} onChange={e => setEditName(e.target.value)} aria-label="نام شخص"/><input value={editPhone} onChange={e => setEditPhone(e.target.value)} aria-label="شماره تماس" placeholder="شماره تماس"/><input type="number" min="0" value={editBalance} onChange={e => setEditBalance(e.target.value)} aria-label="مانده اولیه"/><select value={editType} onChange={e => setEditType(e.target.value as 'receivable' | 'payable')}><option value="receivable">طلب</option><option value="payable">بدهی</option></select><div className="entity-actions"><button className="primary small-action" onClick={() => void saveEdit()} disabled={!editName.trim()}><Check size={14}/> ذخیره</button><button className="secondary small-action" onClick={() => setEditingId(null)}><X size={14}/> انصراف</button></div></div> : <><div className="person-card-info"><b>{person.name}</b><span>{person.phone ? `شماره تماس: ${person.phone}` : 'بدون شماره'} · {balance > 0 ? 'طلب از این شخص' : balance < 0 ? 'بدهی به این شخص' : 'بدون مانده'}</span><strong className={balance > 0 ? 'green' : balance < 0 ? 'red' : ''}>{money(Math.abs(balance))}</strong></div><div className="entity-actions"><button className="secondary small-action" onClick={() => setSettlePersonId(settlePersonId === person.id ? null : person.id)}><ReceiptText size={14}/> ثبت تسویه</button><button className="secondary small-action" onClick={() => setHistoryPersonId(historyPersonId === person.id ? null : person.id)}><History size={14}/> تاریخچه</button><button className="secondary small-action" onClick={() => startEdit(person)}><Pencil size={14}/> ویرایش</button></div></>}{settlePersonId === person.id && <div className="person-history"><b>انتخاب بدهی یا طلب برای تسویه</b>{transactions.filter(t => t.person_id === person.id && payments.filter(p=>p.transaction_id===t.id).reduce((v,p)=>v+Number(p.amount),0) < t.amount).map(t => <button className="secondary small-action" key={t.id} onClick={()=>onSettlement(t.id)}>{t.title} · مانده {money(t.amount-payments.filter(p=>p.transaction_id===t.id).reduce((v,p)=>v+Number(p.amount),0))}</button>)}{!transactions.some(t=>t.person_id===person.id && payments.filter(p=>p.transaction_id===t.id).reduce((v,p)=>v+Number(p.amount),0)<t.amount) && <small>مانده قابل تسویه‌ای وجود ندارد.</small>}</div>}</article>)}</div>
    {!people.length && <p className="empty-state">هنوز شخصی ثبت نشده است.</p>}
    {historyPersonId && (() => {
      const person = people.find(item => item.id === historyPersonId);
      if (!person) return null;
      const personTransactions = transactions.filter(item => item.person_id === person.id).sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
      return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setHistoryPersonId(null); }}>
        <section className="modal person-history-modal" role="dialog" aria-modal="true" aria-labelledby="person-history-title">
          <div className="modal-head"><div><h2 id="person-history-title">تاریخچه تراکنش‌ها</h2><p className="muted">{person.name}</p></div><button type="button" className="icon-button" onClick={() => setHistoryPersonId(null)} aria-label="بستن"><X size={18}/></button></div>
          {personTransactions.length ? <div className="person-history-list">{personTransactions.map(transaction => {
            const transactionPayments = payments.filter(payment => payment.transaction_id === transaction.id).sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
            const paid = transactionPayments.reduce((sum, payment) => sum + Number(payment.amount), 0);
            return <article className="person-history-entry" key={transaction.id}>
              <div className="person-history-entry-head"><div><b>{transaction.title}</b><small>{transaction.date} · {transaction.category} · {transaction.type === 'income' ? 'طلب از شخص' : 'بدهی به شخص'}</small></div><strong className={transaction.type === 'income' ? 'green' : 'red'}>{money(transaction.amount)}</strong></div>
              <div className="person-history-entry-meta"><span>پرداخت‌شده: {money(paid)}</span><span>مانده: {money(Math.max(0, transaction.amount - paid))}</span><span>{transaction.is_paid === false ? 'تسویه‌نشده' : 'تسویه‌شده'}</span></div>
              {transaction.note && <p className="muted">{transaction.note}</p>}
              {transactionPayments.length > 0 && <div className="person-history-payments"><b>پرداخت‌ها</b>{transactionPayments.map(payment => <div key={payment.id}><span>{payment.date} · {payment.note || 'بدون توضیح'}</span><strong>{money(payment.amount)}</strong></div>)}</div>}
            </article>;
          })}</div> : <p className="empty-state">برای این شخص تراکنشی ثبت نشده است.</p>}
          <div className="modal-actions"><button className="secondary" onClick={() => setHistoryPersonId(null)}>بستن</button></div>
        </section>
      </div>;
    })()}
  </section>;
}
