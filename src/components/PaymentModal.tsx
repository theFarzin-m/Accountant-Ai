import { useState } from "react";
import type { Account, Transaction, TransactionType } from "../types";
import { money, todayJalali } from "../lib/format";

type Props = {
  transaction: Transaction;
  payments: Transaction[];
  accounts: Account[];
  onClose: () => void;
  onSave: (payment: {
    amount: number;
    account_id: string;
    date: string;
    note: string;
  }) => void;
};
export default function PaymentModal({
  transaction,
  payments,
  accounts,
  onClose,
  onSave,
}: Props) {
  const paid = payments.reduce((sum, item) => sum + Number(item.amount), 0);
  const remaining = Math.max(0, transaction.amount - paid);
  const [amount, setAmount] = useState(String(remaining));
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [date, setDate] = useState(todayJalali());
  const [note, setNote] = useState("");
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
          onSave({ amount: Number(amount), account_id: accountId, date, note });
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
          payments.map((item) => (
            <div className="account-row" key={item.id}>
              <div>
                <b>{money(item.amount)}</b>
                <small>
                  {item.date} ·{" "}
                  {accounts.find((a) => a.id === item.account_id)?.name ??
                    "حساب نامشخص"}
                </small>
              </div>
              <span>{item.note || ""}</span>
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
