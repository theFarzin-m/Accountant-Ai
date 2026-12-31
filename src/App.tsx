import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import { categories, type Page } from "./config/ledger";
import { useLedger } from "./hooks/useLedger";
import AppSidebar from "./components/AppSidebar";
import AppHeader from "./components/AppHeader";
import ErrorBanner from "./components/ErrorBanner";
import SetupNotice from "./components/SetupNotice";
import TransactionModal from "./components/TransactionModal";
import PaymentModal from "./components/PaymentModal";
import DashboardPage from "./pages/DashboardPage";
import TransactionsPage from "./pages/TransactionsPage";
import AccountsPage from "./pages/AccountsPage";
import PeoplePage from "./pages/PeoplePage";
import { CalendarPage, ReportsPage, SettingsPage } from "./pages/InfoPages";
import AuthPage from "./components/AuthPage";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setAuthLoading(false);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (authLoading)
    return <div className="auth-loading">در حال بررسی حساب کاربری…</div>;
  if (!session) return <AuthPage />;
  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const ledger = useLedger();
  const [categoriesState, setCategoriesState] = useState(() => {
    try { const saved = localStorage.getItem('daftar-hesab-categories'); return saved ? { ...categories, ...JSON.parse(saved) } : categories; } catch { return categories; }
  });
  const updateCategories = (next: typeof categories) => { setCategoriesState(next); localStorage.setItem('daftar-hesab-categories', JSON.stringify(next)); };
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('daftar-hesab-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const toggleTheme = () => setTheme(current => {
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem('daftar-hesab-theme', next);
    return next;
  });
  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) ledger.setError(error.message);
  };

  const renderPage = () => {
    if (ledger.loading)
      return <div className="empty-state">در حال دریافت اطلاعات…</div>;
    switch (ledger.page) {
      case "dashboard":
        return (
          <DashboardPage
            total={ledger.total}
            income={ledger.income}
            expense={ledger.expense}
            transactions={ledger.transactions}
            payments={ledger.payments}
            people={ledger.people}
            accounts={ledger.accounts}
            balances={ledger.balances}
            onEdit={ledger.editTransaction}
            onDelete={ledger.deleteTransaction}
            onNavigate={ledger.setPage}
          />
        );
      case "transactions":
        return (
          <TransactionsPage
            rows={ledger.filteredTransactions}
            payments={ledger.payments}
            people={ledger.people}
            accounts={ledger.accounts}
            query={ledger.query}
            onQueryChange={ledger.setQuery}
            onEdit={ledger.editTransaction}
            onDelete={ledger.deleteTransaction}
          />
        );
      case "accounts":
        return (
          <AccountsPage
            balances={ledger.balances}
            name={ledger.accountName}
            initialBalance={ledger.accountInitialBalance}
            onNameChange={ledger.setAccountName}
            onInitialBalanceChange={ledger.setAccountInitialBalance}
            onAdd={() => void ledger.addAccount()}
            onUpdate={ledger.updateAccount}
            onTransfer={ledger.transferBetweenAccounts}
            onUpdateTransfer={ledger.updateTransfer}
            onDeleteTransfer={ledger.deleteTransfer}
            transfers={ledger.transfers}
          />
        );
      case "people":
        return (
          <PeoplePage
            people={ledger.people}
            transactions={ledger.transactions}
            payments={ledger.payments}
            name={ledger.personName}
            phone={ledger.personPhone}
            openingBalance={ledger.personOpeningBalance}
            openingType={ledger.personOpeningType}
            onNameChange={ledger.setPersonName}
            onPhoneChange={ledger.setPersonPhone}
            onOpeningBalanceChange={ledger.setPersonOpeningBalance}
            onOpeningTypeChange={ledger.setPersonOpeningType}
            onAdd={() => void ledger.addPerson()}
            onUpdate={ledger.updatePerson}
            onSettlement={ledger.openSettlement}
          />
        );
      case "calendar":
        return <CalendarPage transactions={ledger.transactions} accounts={ledger.accounts} payments={ledger.payments} />;
      case "reports":
        return <ReportsPage transactions={ledger.transactions} />;
      case "settings":
        return <SettingsPage theme={theme} onToggleTheme={toggleTheme} connected={isSupabaseConfigured} categories={categoriesState} onCategoriesChange={updateCategories} backupData={{ exportedAt: new Date().toISOString(), transactions: ledger.transactions, accounts: ledger.accounts, people: ledger.people }} onClearData={ledger.clearAllFinancialData} />;
    }
  };

  return (
    <div className="app-shell" data-theme={theme}>
      <AppSidebar page={ledger.page} onNavigate={ledger.setPage} />
      <main className="main">
        <AppHeader
          page={ledger.page}
          connected={isSupabaseConfigured}
          theme={theme}
          onToggleTheme={toggleTheme}
          onAdd={ledger.openNewTransaction}
          onSignOut={signOut}
          lastActivityAt={ledger.lastActivityAt}
        />
        {!isSupabaseConfigured && <SetupNotice />}
        <ErrorBanner
          message={ledger.error}
          onClose={() => ledger.setError("")}
        />
        {renderPage()}
      </main>
      {ledger.modal && (
        <TransactionModal
          editing={ledger.editing}
          form={ledger.form}
          accounts={ledger.accounts}
          people={ledger.people}
          categories={categoriesState}
          onFormChange={ledger.setForm}
          onClose={() => ledger.setModal(false)}
          onSubmit={ledger.saveTransaction}
          onAddPerson={ledger.addPersonFromModal}
        />
      )}
      {ledger.paymentTarget && (() => { const target = ledger.transactions.find(item => item.id === ledger.paymentTarget); return target ? <PaymentModal transaction={target} payments={ledger.payments.filter(item => item.transaction_id === target.id)} accounts={ledger.accounts} onClose={() => ledger.setPaymentTarget(null)} onSave={async payment => { const saved = await ledger.addPayment(target.id, payment); if (saved) ledger.setPaymentTarget(null); return saved; }} onUpdate={ledger.updatePayment} onDelete={ledger.deletePayment} /> : null; })()}
    </div>
  );
}
