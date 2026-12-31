import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { todayJalali } from '../lib/format';
import type { Account, Person, Transaction, TransactionPayment, AccountTransfer } from '../types';
import { createEmptyTransaction, type Page, type TransactionFormValues } from '../config/ledger';

export function useLedger() {
  const [page, setPage] = useState<Page>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [payments, setPayments] = useState<TransactionPayment[]>([]);
  const [transfers, setTransfers] = useState<AccountTransfer[]>([]);
  const [lastActivityAt, setLastActivityAt] = useState<string | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<TransactionFormValues>(createEmptyTransaction());
  const [accountName, setAccountName] = useState('');
  const [accountInitialBalance, setAccountInitialBalance] = useState('0');
  const [personName, setPersonName] = useState('');
  const [personPhone, setPersonPhone] = useState('');
  const [personOpeningBalance, setPersonOpeningBalance] = useState('0');
  const [personOpeningType, setPersonOpeningType] = useState<'receivable' | 'payable'>('receivable');

  const refresh = async () => {
    if (!supabase) { setLoading(false); return; }
    setError('');
    const [transactionResult, accountResult, peopleResult, paymentResult, transferResult, activityResult] = await Promise.all([
      supabase.from('transactions').select('*').order('created_at', { ascending: false }),
      supabase.from('accounts').select('*').order('created_at', { ascending: false }),
      supabase.from('people').select('*').order('created_at', { ascending: false }),
      supabase.from('transaction_payments').select('*').order('created_at', { ascending: false }),
      supabase.from('account_transfers').select('*').order('created_at', { ascending: false }),
      supabase.from('ledger_activity').select('last_changed_at').maybeSingle(),
    ]);
    const requestError = transactionResult.error || accountResult.error || peopleResult.error || paymentResult.error || transferResult.error || activityResult.error;
    if (requestError) setError(requestError.message);
    else {
      setTransactions(transactionResult.data ?? []);
      setAccounts(accountResult.data ?? []);
      setPeople(peopleResult.data ?? []);
      setPayments(paymentResult.data ?? []);
      setTransfers(transferResult.data ?? []);
      setLastActivityAt(activityResult.data?.last_changed_at ?? null);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!supabase) {
      setTransactions([]); setAccounts([]); setPeople([]); setPayments([]); setTransfers([]); setLoading(false);
      return;
    }
    setLoading(true);
    void refresh();
    const channel = supabase.channel('ledger-live').on('postgres_changes', { event: '*', schema: 'public' }, () => void refresh()).subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }, []);

  const balances = useMemo(() => accounts.map(account => {
    const paidTransactions = payments.filter(payment => payment.account_id === account.id).reduce((sum, payment) => {
      const transaction = transactions.find(item => item.id === payment.transaction_id);
      return sum + (transaction?.type === 'income' ? payment.amount : -payment.amount);
    }, 0);
    const transferDelta = transfers.reduce((sum, transfer) => sum + (transfer.to_account_id === account.id ? transfer.amount : transfer.from_account_id === account.id ? -transfer.amount : 0), 0);
    return { ...account, balance: account.initial_balance + paidTransactions + transferDelta };
  }), [accounts, transactions, payments, transfers]);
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
    const payload = { title: form.title, amount: Number(form.amount), date: form.date, type: form.type, category: form.category, person_id: form.person_id || null, note: form.note };
    if (editing) {
      const paidAmount = payments.filter(item => item.transaction_id === editing).reduce((sum, item) => sum + Number(item.amount), 0);
      if (paidAmount > Number(form.amount)) { setError('مبلغ تراکنش نمی‌تواند کمتر از مجموع پرداخت‌های ثبت‌شده باشد.'); return; }
      const { error: updateError } = await supabase.from('transactions').update({ ...payload, is_paid: paidAmount >= Number(form.amount) }).eq('id', editing);
      if (updateError) { setError(updateError.message); return; }
    } else {
      const { data, error: insertError } = await supabase.from('transactions').insert({ ...payload, is_paid: form.is_paid }).select('*').single();
      if (insertError || !data) { setError(insertError?.message ?? 'ثبت تراکنش ناموفق بود.'); return; }
      if (form.is_paid) {
        const { error: paymentError } = await supabase.from('transaction_payments').insert({ transaction_id: data.id, account_id: form.account_id, amount: Number(form.amount), date: form.date, note: 'پرداخت هنگام ثبت تراکنش' });
        if (paymentError) { setError(paymentError.message); return; }
      }
    }
    setModal(false); await refresh();
  };
  const editTransaction = (transaction: Transaction) => {
    setEditing(transaction.id);
    setForm({ title: transaction.title, amount: String(transaction.amount), date: transaction.date, type: transaction.type, category: transaction.category, account_id: payments.find(p => p.transaction_id === transaction.id)?.account_id ?? accounts[0]?.id ?? '', person_id: transaction.person_id ?? '', note: transaction.note ?? '', is_paid: transaction.is_paid !== false });
    setModal(true);
  };
  const deleteTransaction = async (id: string) => {
    if (!confirm('این تراکنش حذف شود؟') || !supabase) return;
    const { error: deleteError } = await supabase.from('transactions').delete().eq('id', id);
    if (deleteError) setError(deleteError.message); else await refresh();
  };
  const updateAccount = async (id: string, name: string, initialBalance: string) => {
    if (!supabase || !name.trim()) return;
    const amount = Number(initialBalance);
    if (!Number.isFinite(amount) || amount < 0) { setError('موجودی اولیه باید عددی معتبر و غیرمنفی باشد.'); return; }
    const { error: updateError } = await supabase.from('accounts').update({ name: name.trim(), initial_balance: amount }).eq('id', id);
    if (updateError) setError(updateError.message); else await refresh();
  };
  const addAccount = async () => {
    if (!supabase || !accountName.trim()) return;
    const amount = Number(accountInitialBalance);
    if (!Number.isFinite(amount) || amount < 0) { setError('موجودی اولیه باید عددی معتبر و غیرمنفی باشد.'); return; }
    const { error: insertError } = await supabase.from('accounts').insert({ name: accountName.trim(), initial_balance: amount });
    if (insertError) setError(insertError.message); else { setAccountName(''); setAccountInitialBalance('0'); await refresh(); }
  };
  const updatePerson = async (id: string, name: string, phone: string, openingBalance: string, openingType: 'receivable' | 'payable') => {
    if (!supabase || !name.trim()) return;
    const amount = Number(openingBalance || 0);
    if (!Number.isFinite(amount) || amount < 0) { setError('مانده اولیه باید عددی معتبر و غیرمنفی باشد.'); return; }
    const signedBalance = openingType === 'receivable' ? amount : -amount;
    const { error: updateError } = await supabase.from('people').update({ name: name.trim(), phone: phone.trim() || null, opening_balance: signedBalance }).eq('id', id);
    if (updateError) setError(updateError.message); else await refresh();
  };
  const addPerson = async () => {
    if (!supabase || !personName.trim()) return;
    const amount = Number(personOpeningBalance || 0);
    if (!Number.isFinite(amount) || amount < 0) { setError('مانده اولیه باید عددی معتبر و غیرمنفی باشد.'); return; }
    const openingBalance = personOpeningType === 'receivable' ? amount : -amount;
    const { error: insertError } = await supabase.from('people').insert({ name: personName.trim(), phone: personPhone.trim() || null, opening_balance: openingBalance });
    if (insertError) setError(insertError.message); else { setPersonName(''); setPersonPhone(''); setPersonOpeningBalance('0'); setPersonOpeningType('receivable'); await refresh(); }
  };
  const addPersonFromModal = async (name: string, phone: string): Promise<Person | null> => {
    if (!supabase) { setError('ابتدا تنظیمات Supabase را در فایل .env وارد کن.'); return null; }
    const { data, error: insertError } = await supabase.from('people').insert({ name, phone: phone || null, opening_balance: 0 }).select('*').single();
    if (insertError || !data) { setError(insertError?.message ?? 'ثبت مشتری انجام نشد.'); return null; }
    setPeople(current => [data as Person, ...current].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '')));
    return data as Person;
  };

  const addPayment = async (transactionId: string, payment: { amount: number; account_id: string; date: string; note: string }): Promise<boolean> => {
    if (!supabase) return false;
    const transaction = transactions.find(item => item.id === transactionId);
    if (!transaction || !payment.account_id || payment.amount <= 0) return false;
    const alreadyPaid = payments.filter(item => item.transaction_id === transactionId).reduce((sum, item) => sum + Number(item.amount), 0);
    if (payment.amount > transaction.amount - alreadyPaid) { setError('مبلغ پرداخت از مانده تراکنش بیشتر است.'); return false; }
    const { error: insertError } = await supabase.from('transaction_payments').insert({ ...payment, transaction_id: transactionId });
    if (insertError) { setError(insertError.message); return false; }
    const fullyPaid = alreadyPaid + payment.amount >= transaction.amount;
    const { error: updateError } = await supabase.from('transactions').update({ is_paid: fullyPaid }).eq('id', transactionId);
    if (updateError) { setError(updateError.message); return false; }
    await refresh(); return true;
  };
  const updatePayment = async (paymentId: string, values: { amount: number; account_id: string; date: string; note: string }): Promise<boolean> => {
    if (!supabase) return false;
    const payment = payments.find(item => item.id === paymentId);
    if (!payment || !values.account_id || !Number.isFinite(values.amount) || values.amount <= 0 || !values.date) return false;
    const transaction = transactions.find(item => item.id === payment.transaction_id);
    if (!transaction) return false;
    const otherPaid = payments.filter(item => item.transaction_id === payment.transaction_id && item.id !== paymentId).reduce((sum, item) => sum + Number(item.amount), 0);
    if (otherPaid + values.amount > transaction.amount) { setError('مجموع پرداخت‌ها نمی‌تواند از مبلغ تراکنش بیشتر شود.'); return false; }
    const { error: updateError } = await supabase.from('transaction_payments').update(values).eq('id', paymentId);
    if (updateError) { setError(updateError.message); return false; }
    const { error: transactionError } = await supabase.from('transactions').update({ is_paid: otherPaid + values.amount >= transaction.amount }).eq('id', transaction.id);
    if (transactionError) { setError(transactionError.message); return false; }
    await refresh(); return true;
  };
  const deletePayment = async (paymentId: string): Promise<boolean> => {
    if (!supabase) return false;
    const payment = payments.find(item => item.id === paymentId);
    if (!payment) return false;
    if (!confirm('این پرداخت حذف شود؟ موجودی حساب و مانده تراکنش دوباره محاسبه می‌شود.')) return false;
    const { error: deleteError } = await supabase.from('transaction_payments').delete().eq('id', paymentId);
    if (deleteError) { setError(deleteError.message); return false; }
    const remainingPaid = payments.filter(item => item.transaction_id === payment.transaction_id && item.id !== paymentId).reduce((sum, item) => sum + Number(item.amount), 0);
    const transaction = transactions.find(item => item.id === payment.transaction_id);
    if (transaction) {
      const { error: updateError } = await supabase.from('transactions').update({ is_paid: remainingPaid >= transaction.amount }).eq('id', transaction.id);
      if (updateError) { setError(updateError.message); return false; }
    }
    await refresh(); return true;
  };

  const transferBetweenAccounts = async (fromId: string, toId: string, amount: string, date: string) => {
    if (!supabase) return;
    const value = Number(amount);
    const from = balances.find(a => a.id === fromId);
    if (!fromId || !toId || fromId === toId || !Number.isFinite(value) || value <= 0 || !date) { setError('اطلاعات انتقال معتبر نیست.'); return; }
    if (!from || from.balance < value) { setError('موجودی حساب مبدأ کافی نیست.'); return; }
    const { error: transferError } = await supabase.from('account_transfers').insert({ from_account_id: fromId, to_account_id: toId, amount: value, date });
    if (transferError) setError(transferError.message); else await refresh();
  };
  const clearAllFinancialData = async (): Promise<boolean> => {
    if (!supabase) { setError('اتصال به Supabase برقرار نیست.'); return false; }
    setError('');
    // Delete dependent records first. Payment rows are removed by the transaction FK cascade.
    // Keep each Supabase query explicit: collecting differently typed query builders
    // in an array can trigger TS2589 with generated Supabase database types.
    const { error: transfersError } = await supabase.from('account_transfers').delete().not('id', 'is', null);
    if (transfersError) { setError(`پاک‌سازی کامل نشد: ${transfersError.message}`); await refresh(); return false; }

    const { error: transactionsError } = await supabase.from('transactions').delete().not('id', 'is', null);
    if (transactionsError) { setError(`پاک‌سازی کامل نشد: ${transactionsError.message}`); await refresh(); return false; }

    const { error: peopleError } = await supabase.from('people').delete().not('id', 'is', null);
    if (peopleError) { setError(`پاک‌سازی کامل نشد: ${peopleError.message}`); await refresh(); return false; }

    const { error: accountsError } = await supabase.from('accounts').delete().not('id', 'is', null);
    if (accountsError) { setError(`پاک‌سازی کامل نشد: ${accountsError.message}`); await refresh(); return false; }
    await refresh();
    return true;
  };

  const updateTransfer = async (id: string, fromId: string, toId: string, amount: string, date: string): Promise<void> => {
    if (!supabase) return;
    const value = Number(amount);
    const transfer = transfers.find(item => item.id === id);
    if (!transfer || !fromId || !toId || fromId === toId || !Number.isFinite(value) || value <= 0 || !date) { setError('اطلاعات انتقال معتبر نیست.'); return; }
    const available = (accountId: string) => {
      const account = balances.find(item => item.id === accountId);
      if (!account) return -Infinity;
      const oldDelta = transfer.to_account_id === accountId ? transfer.amount : transfer.from_account_id === accountId ? -transfer.amount : 0;
      return account.balance - oldDelta;
    };
    if (available(fromId) < value) { setError('موجودی حساب مبدأ برای این انتقال کافی نیست.'); return; }
    const { error: updateError } = await supabase.from('account_transfers').update({ from_account_id: fromId, to_account_id: toId, amount: value, date }).eq('id', id);
    if (updateError) setError(updateError.message); else await refresh();
  };
  const deleteTransfer = async (id: string): Promise<void> => {
    if (!supabase || !confirm('این انتقال حذف شود؟ موجودی دو حساب به‌روزرسانی می‌شود.')) return;
    const { error: deleteError } = await supabase.from('account_transfers').delete().eq('id', id);
    if (deleteError) setError(deleteError.message); else await refresh();
  };

  const openSettlement = (transactionId: string) => setPaymentTarget(transactionId);

  return {
    page, setPage, transactions, accounts, people, payments, transfers, lastActivityAt, paymentTarget, setPaymentTarget, loading, error, setError, query, setQuery,
    modal, setModal, editing, form, setForm, accountName, setAccountName, accountInitialBalance, setAccountInitialBalance, personName, setPersonName,
    personPhone, setPersonPhone, personOpeningBalance, setPersonOpeningBalance, personOpeningType, setPersonOpeningType, balances, total, income, expense, filteredTransactions,
    openNewTransaction, saveTransaction, editTransaction, deleteTransaction, addAccount, updateAccount, addPerson, updatePerson, addPersonFromModal, addPayment, transferBetweenAccounts, updateTransfer, deleteTransfer, updatePayment, deletePayment, clearAllFinancialData, openSettlement,
  };
}
