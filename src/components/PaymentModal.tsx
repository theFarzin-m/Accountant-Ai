import { useState } from "react";
import { Pencil, Trash2 } from 'lucide-react';
import type { Account, Transaction, TransactionPayment } from "../types";
import { money, todayJalali } from "../lib/format";

type Props = {
  transaction: Transaction;
  payments: TransactionPayment[];
  accounts: Account[];
  onClose: () => void;
  onUpdate: (id: string, payment: { amount: number; account_id: string; date: string; note: string }) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onSave: (payment: {
    amount: number;
    account_id: string;
    date: string;
    note: string;
  }) => Promise<boolean>;
};
export default function PaymentModal({
  transaction,
  payments,
  accounts,
  onClose,
  onSave, onUpdate, onDelete,
}: Props) {
  const sortedPayments = [...payments].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  const paid = payments.reduce((sum, item) => sum + Number(item.amount), 0);
  const remaining = Math.max(0, transaction.amount - paid);
  const [amount, setAmount] = useState(String(remaining));
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [date, setDate] = useState(todayJalali());
  const [note, setNote] = useState("");
  const [editingPayment, setEditingPayment] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editAccountId, setEditAccountId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNote, setEditNote] = useState('');
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave({ amount: Number(amount), account_id: accountId, date, note });
        }}
      >
        <div className="modal-head">
          <h2>مدیریت پرداخت‌ها</h2>
          <button type="button" className="icon-button" onClick={onClose}>
            ×
          </button>
        </div>
        <p>
          <b>{transaction.title}</b> · مبلغ کل: {money(transaction.amount)}
        </p>
        <div className="stats-grid">
          <div className="mini-card">
            <small>پرداخت‌شده</small>
            <b>{money(paid)}</b>
          </div>
          <div className="mini-card">
            <small>مانده</small>
            <b>{money(remaining)}</b>
          </div>
        </div>
        <h3>سوابق پرداخت</h3>
        {payments.length ? (
          sortedPayments.map((item) => (
            <div className="account-row" key={item.id}>
              <div>
                <b>{money(item.amount)}</b>
                <small>
                  {item.date} ·{" "}
                  {accounts.find((a) => a.id === item.account_id)?.name ??
                    "حساب نامشخص"}
                </small>
              </div>
              {editingPayment === item.id ? <div className="payment-edit-fields"><input aria-label="مبلغ پرداخت" type="number" min="1" value={editAmount} onChange={event => setEditAmount(event.target.value)} /><select aria-label="حساب پرداخت" value={editAccountId} onChange={event => setEditAccountId(event.target.value)}>{accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select><input aria-label="تاریخ پرداخت" value={editDate} onChange={event => setEditDate(event.target.value)} /><input aria-label="توضیحات پرداخت" value={editNote} onChange={event => setEditNote(event.target.value)} /><button type="button" className="primary small-action" onClick={async () => { const ok = await onUpdate(item.id, { amount: Number(editAmount), account_id: editAccountId, date: editDate, note: editNote }); if (ok) setEditingPayment(null); }}>ذخیره</button><button type="button" className="secondary small-action" onClick={() => setEditingPayment(null)}>لغو</button></div> : <><span>{item.note || ""}</span><div className="entity-actions"><button type="button" className="icon-button" aria-label="ویرایش پرداخت" onClick={() => { setEditingPayment(item.id); setEditAmount(String(item.amount)); setEditAccountId(item.account_id); setEditDate(item.date); setEditNote(item.note || ''); }}><Pencil size={14}/></button><button type="button" className="icon-button danger-icon" aria-label="حذف پرداخت" onClick={() => void onDelete(item.id)}><Trash2 size={14}/></button></div></>}
            </div>
          ))
        ) : (
          <p className="muted">هنوز پرداختی ثبت نشده است.</p>
        )}
        {remaining > 0 && (
          <>
            <h3>ثبت پرداخت جدید</h3>
            <div className="form-grid">
              <label>
                مبلغ (تومان)
                <input
                  required
                  type="number"
                  min="1"
                  max={remaining}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <label>
                حساب بانکی
                <select
                  required
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                >
                  <option value="">انتخاب حساب</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                تاریخ شمسی
                <input
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                توضیحات
                <input value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
            </div>
          </>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            بستن
          </button>
          {remaining > 0 && (
            <button
              className="primary"
              type="submit"
              disabled={
                !accountId || Number(amount) <= 0 || Number(amount) > remaining
              }
            >
              ثبت پرداخت
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
