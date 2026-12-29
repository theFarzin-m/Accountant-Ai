import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { todayJalali } from '../lib/format';
import type { Account, Person, Transaction } from '../types';
import { createEmptyTransaction, type Page, type TransactionFormValues } from '../config/ledger';

export function useLedger() {
  const [page, setPage] = useState<Page>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<TransactionFormValues>(createEmptyTransaction());
  const [accountName, setAccountName] = useState('');
  const [personName, setPersonName] = useState('');
  const [personPhone, setPersonPhone] = useState('');

  const refresh = async () => {
    if (!supabase) { setLoading(false); return; }
    setError('');
    const [transactionResult, accountResult, peopleResult] = await Promise.all([
      supabase.from('transactions').select('*').order('date', { ascending: false }),
      supabase.from('accounts').select('*').order('created_at'),
      supabase.from('people').select('*').order('name'),
    ]);
    const requestError = transactionResult.error || accountResult.error || peopleResult.error;
    if (requestError) setError(requestError.message);
    else {
      setTransactions(transactionResult.data ?? []);
      setAccounts(accountResult.data ?? []);
      setPeople(peopleResult.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!supabase) {
      setTransactions([]); setAccounts([]); setPeople([]); setLoading(false);
      return;
    }
    setLoading(true);
    void refresh();
    const channel = supabase.channel('ledger-live').on('postgres_changes', { event: '*', schema: 'public' }, () => void refresh()).subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }, []);

  const balances = useMemo(() => accounts.map(account => ({
    ...account,
    balance: account.initial_balance + transactions.filter(t => t.account_id === account.id && t.is_paid !== false)
      .reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0),
  })), [accounts, transactions]);
  const total = balances.reduce((sum, account) => sum + account.balance, 0);
  const currentMonth = todayJalali().slice(0, 7);
  const monthTransactions = transactions.filter(t => t.date.startsWith(currentMonth));
  const income = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expense = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const filteredTransactions = transactions.filter(t => [t.title, t.category, t.note ?? '', people.find(p => p.id === t.person_id)?.name ?? ''].join(' ').toLowerCase().includes(query.toLowerCase()));

  const openNewTransaction = () => {
    setEditing(null);
    setForm({ ...createEmptyTransaction(), account_id: accounts[0]?.id ?? '' });
    setModal(true);
  };
  const saveTransaction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) { setError('ابتدا تنظیمات Supabase را در فایل .env وارد کن.'); return; }
    if (!form.is_paid && !form.person_id) { setError('برای ثبت تراکنش پرداخت‌نشده، ابتدا مشتری مرتبط را انتخاب کن.'); return; }
    const payload = { ...form, amount: Number(form.amount), person_id: form.person_id || null };
    const result = editing
      ? await supabase.from('transactions').update(payload).eq('id', editing)
      : await supabase.from('transactions').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setModal(false);
    await refresh();
  };
  const editTransaction = (transaction: Transaction) => {
    setEditing(transaction.id);
    setForm({ title: transaction.title, amount: String(transaction.amount), date: transaction.date, type: transaction.type, category: transaction.category, account_id: transaction.account_id, person_id: transaction.person_id ?? '', note: transaction.note ?? '', is_paid: transaction.is_paid !== false });
    setModal(true);
  };
  const deleteTransaction = async (id: string) => {
    if (!confirm('این تراکنش حذف شود؟') || !supabase) return;
    const { error: deleteError } = await supabase.from('transactions').delete().eq('id', id);
    if (deleteError) setError(deleteError.message); else await refresh();
  };
  const addAccount = async () => {
    if (!supabase || !accountName.trim()) return;
    const { error: insertError } = await supabase.from('accounts').insert({ name: accountName.trim(), initial_balance: 0 });
    if (insertError) setError(insertError.message); else { setAccountName(''); await refresh(); }
  };
  const addPerson = async () => {
    if (!supabase || !personName.trim()) return;
    const { error: insertError } = await supabase.from('people').insert({ name: personName.trim(), phone: personPhone.trim() || null, opening_balance: 0 });
    if (insertError) setError(insertError.message); else { setPersonName(''); setPersonPhone(''); await refresh(); }
  };
  const addPersonFromModal = async (name: string, phone: string): Promise<Person | null> => {
    if (!supabase) { setError('ابتدا تنظیمات Supabase را در فایل .env وارد کن.'); return null; }
    const { data, error: insertError } = await supabase.from('people').insert({ name, phone: phone || null, opening_balance: 0 }).select('*').single();
    if (insertError || !data) { setError(insertError?.message ?? 'ثبت مشتری انجام نشد.'); return null; }
    setPeople(current => [...current, data as Person].sort((a, b) => a.name.localeCompare(b.name, 'fa')));
    return data as Person;
  };

  return {
    page, setPage, transactions, accounts, people, loading, error, setError, query, setQuery,
    modal, setModal, editing, form, setForm, accountName, setAccountName, personName, setPersonName,
    personPhone, setPersonPhone, balances, total, income, expense, filteredTransactions,
    openNewTransaction, saveTransaction, editTransaction, deleteTransaction, addAccount, addPerson, addPersonFromModal,
  };
}
