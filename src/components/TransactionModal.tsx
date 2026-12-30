import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { Account, Person, TransactionType } from '../types';

type TransactionFormValues = {
  title: string;
  amount: string;
  date: string;
  type: TransactionType;
  category: string;
  account_id: string;
  person_id: string;
  note: string;
  is_paid: boolean;
};

type TransactionModalProps = {
  editing: string | null;
  form: TransactionFormValues;
  accounts: Account[];
  people: Person[];
  categories: Record<TransactionType, string[]>;
  onFormChange: (next: TransactionFormValues) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onAddPerson: (name: string, phone: string) => Promise<Person | null>;
};

export default function TransactionModal({
  editing,
  form,
  accounts,
  people,
  categories,
  onFormChange,
  onClose,
  onSubmit,
  onAddPerson,
}: TransactionModalProps) {
  const [showPersonForm, setShowPersonForm] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonPhone, setNewPersonPhone] = useState('');
  const [savingPerson, setSavingPerson] = useState(false);

  const addPerson = async () => {
    if (!newPersonName.trim() || savingPerson) return;
    setSavingPerson(true);
    const person = await onAddPerson(newPersonName.trim(), newPersonPhone.trim());
    setSavingPerson(false);
    if (person) {
      onFormChange({ ...form, person_id: person.id });
      setNewPersonName('');
      setNewPersonPhone('');
      setShowPersonForm(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <form className="modal" onSubmit={onSubmit}>
        <div className="modal-head">
          <h2>{editing ? 'ویرایش تراکنش' : 'ثبت تراکنش جدید'}</h2>
          <button type="button" className="icon-button" onClick={onClose}><X /></button>
        </div>

        <div className="form-grid">
          <label>عنوان
            <input required value={form.title}
              onChange={(event) => onFormChange({ ...form, title: event.target.value })}
              placeholder="مثلاً خرید روزانه" />
          </label>
          <label>نوع
            <select value={form.type} onChange={(event) => {
              const type = event.target.value as TransactionType;
              onFormChange({ ...form, type, category: categories[type][0] });
            }}>
              <option value="expense">هزینه</option>
              <option value="income">درآمد</option>
            </select>
          </label>
          <label>مبلغ (تومان)
            <input required min="1" type="number" value={form.amount}
              onChange={(event) => onFormChange({ ...form, amount: event.target.value })} />
          </label>
          <label>تاریخ شمسی
            <input required value={form.date}
              onChange={(event) => onFormChange({ ...form, date: event.target.value })}
              placeholder="۱۴۰۵/۰۱/۰۱" />
          </label>
          <label>دسته‌بندی
            <select value={form.category}
              onChange={(event) => onFormChange({ ...form, category: event.target.value })}>
              {categories[form.type].map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label>حساب
            <select required={form.is_paid} disabled={!form.is_paid} value={form.account_id}
              onChange={(event) => onFormChange({ ...form, account_id: event.target.value })}>
              <option value="">انتخاب حساب</option>
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
            </select>
          </label>
          <div className="person-picker-field">
            <label>شخص مرتبط
              <select value={form.person_id}
                onChange={(event) => onFormChange({ ...form, person_id: event.target.value })}>
                <option value="">بدون شخص</option>
                {people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
              </select>
            </label>
            <button type="button" className="secondary add-person-button" onClick={() => setShowPersonForm(value => !value)}>
              <Plus size={15} /> مشتری جدید
            </button>
          </div>
          {showPersonForm && <div className="quick-person-form wide">
            <input value={newPersonName} onChange={event => setNewPersonName(event.target.value)} placeholder="نام مشتری" aria-label="نام مشتری" />
            <input value={newPersonPhone} onChange={event => setNewPersonPhone(event.target.value)} placeholder="شماره تماس (اختیاری)" aria-label="شماره تماس" />
            <button type="button" className="primary" disabled={!newPersonName.trim() || savingPerson} onClick={() => void addPerson()}>
              {savingPerson ? 'در حال ذخیره…' : 'ثبت مشتری'}
            </button>
          </div>}
          <label className="unpaid-option wide">
            <input type="checkbox" disabled={Boolean(editing)} checked={!form.is_paid}
              onChange={event => onFormChange({ ...form, is_paid: !event.target.checked })} />
            <span>{editing ? 'وضعیت پرداخت از بخش تسویه مدیریت می‌شود' : 'پرداخت نشده'}</span>
            <small>{form.type === 'income' ? 'این مبلغ به طلب از مشتری اضافه می‌شود و هنگام دریافت، حساب را انتخاب می‌کنی.' : 'این مبلغ به بدهی تو اضافه می‌شود و هنگام پرداخت، حساب را انتخاب می‌کنی.'}</small>
          </label>
          <label className="wide">توضیحات
            <textarea rows={2} value={form.note}
              onChange={(event) => onFormChange({ ...form, note: event.target.value })} />
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>انصراف</button>
          <button className="primary" type="submit">ذخیره تراکنش</button>
        </div>
      </form>
    </div>
  );
}
