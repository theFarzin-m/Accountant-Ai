import { Plus, Users } from 'lucide-react';
import type { Person, Transaction } from '../types';
import { money } from '../lib/format';

type Props = {
  people: Person[];
  transactions: Transaction[];
  name: string;
  phone: string;
  onNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onAdd: () => void;
};

export default function PeoplePage({ people, transactions, name, phone, onNameChange, onPhoneChange, onAdd }: Props) {
  return <section className="panel">
    <h2>اشخاص و حساب‌های فی‌مابین</h2>
    <div className="inline-form">
      <input value={name} onChange={event => onNameChange(event.target.value)} placeholder="نام مشتری" aria-label="نام مشتری" />
      <input type="tel" value={phone} onChange={event => onPhoneChange(event.target.value)} placeholder="شماره تماس (اختیاری)" aria-label="شماره تماس (اختیاری)" />
      <button className="primary" onClick={onAdd} disabled={!name.trim()}><Plus size={17} /> افزودن مشتری</button>
    </div>
    {people.map(person => {
      const balance = transactions
        .filter(transaction => transaction.person_id === person.id && transaction.is_paid === false)
        .reduce((sum, transaction) => sum + (transaction.type === 'income' ? transaction.amount : -transaction.amount), 0);
      return <div className="person-row" key={person.id}>
        <Users size={19} />
        <b>{person.name}</b>
        {person.phone && <span dir="ltr">{person.phone}</span>}
        <strong className={balance > 0 ? 'green' : balance < 0 ? 'red' : ''}>
          {balance > 0 ? `طلب از مشتری: ${money(balance)}` : balance < 0 ? `بدهی به مشتری: ${money(Math.abs(balance))}` : 'تسویه'}
        </strong>
      </div>;
    })}
    {!people.length && <p className="muted">هنوز مشتری‌ای ثبت نشده است.</p>}
  </section>;
}
