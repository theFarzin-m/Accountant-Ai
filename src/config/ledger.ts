import { todayJalali } from '../lib/format';
import type { TransactionType } from '../types';

export type Page = 'dashboard' | 'transactions' | 'people' | 'accounts' | 'calendar' | 'reports' | 'settings';
export const pageNames: Record<Page, string> = {
  dashboard: 'داشبورد', transactions: 'تراکنش‌ها', people: 'اشخاص و بدهی‌ها',
  accounts: 'حساب‌ها', calendar: 'تقویم مالی', reports: 'گزارش‌ها', settings: 'تنظیمات',
};
export const categories: Record<TransactionType, string[]> = {
  income: ['حقوق و دستمزد', 'فروش', 'هدیه', 'سایر درآمد'],
  expense: ['خوراک', 'حمل‌ونقل', 'خرید', 'قبوض', 'درمان', 'تفریح', 'آموزش', 'خانه', 'سایر هزینه'],
};
export const createEmptyTransaction = () => ({
  title: '', amount: '', date: todayJalali(), type: 'expense' as TransactionType,
  category: 'خوراک', account_id: '', person_id: '', note: '', is_paid: true,
});
export type TransactionFormValues = ReturnType<typeof createEmptyTransaction>;
