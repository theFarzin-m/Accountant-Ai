import { Pencil, Trash2 } from 'lucide-react';
import type { Account, Person, Transaction, TransactionPayment } from '../types';
import { money } from '../lib/format';

type TransactionTableProps = {
  rows: Transaction[];
  people: Person[];
  accounts: Account[];
  payments: TransactionPayment[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
};

export default function TransactionTable({
  rows,
  people,
  accounts,
  payments,
  onEdit,
  onDelete,
}: TransactionTableProps) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>تاریخ</th>
            <th>عنوان</th>
            <th>نوع</th>
            <th>دسته‌بندی</th>
            <th>شخص</th>
            <th>حساب</th>
            <th>مبلغ</th>
            <th>عملیات</th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((transaction) => (
            <tr key={transaction.id}>
              <td data-label="تاریخ">{transaction.date}</td>
              <td data-label="عنوان"><b>{transaction.title}</b>{transaction.is_paid === false && <span className="unpaid-tag">پرداخت نشده</span>}</td>
              <td data-label="نوع">
                <span className={`tag ${transaction.type}`}>
                  {transaction.type === 'income' ? 'درآمد' : 'هزینه'}
                </span>
              </td>
              <td data-label="دسته‌بندی">{transaction.category}</td>
              <td data-label="شخص">{people.find((person) => person.id === transaction.person_id)?.name ?? '—'}</td>
              <td data-label="حساب">{(() => { const ids = payments.filter(payment => payment.transaction_id === transaction.id).map(payment => payment.account_id); const uniqueIds = [...new Set(ids.length ? ids : (transaction.account_id ? [transaction.account_id] : []))]; return uniqueIds.length ? uniqueIds.map(id => accounts.find(account => account.id === id)?.name).filter(Boolean).join('، ') || '—' : '—'; })()}</td>
              <td data-label="مبلغ" className={transaction.type === 'income' ? 'green' : 'red'}>
                {transaction.type === 'income' ? '+' : '−'}{money(transaction.amount)}
              </td>
              <td data-label="عملیات">
                <div className="row-actions">
                  <button onClick={() => onEdit(transaction)} title="ویرایش"><Pencil size={15} /></button>
                  <button onClick={() => onDelete(transaction.id)} title="حذف"><Trash2 size={15} /></button>
                </div>
              </td>
            </tr>
          )) : (
            <tr><td colSpan={8} className="empty-state">تراکنشی برای نمایش وجود ندارد.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
