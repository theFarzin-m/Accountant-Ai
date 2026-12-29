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
            onNameChange={ledger.setAccountName}
            onAdd={() => void ledger.addAccount()}
          />
        );
      case "people":
        return (
          <PeoplePage
            people={ledger.people}
            transactions={ledger.transactions}
            name={ledger.personName}
            phone={ledger.personPhone}
            onNameChange={ledger.setPersonName}
            onPhoneChange={ledger.setPersonPhone}
            onAdd={() => void ledger.addPerson()}
          />
        );
      case "calendar":
        return <CalendarPage />;
      case "reports":
        return <ReportsPage transactions={ledger.transactions} />;
      case "settings":
        return <SettingsPage />;
    }
  };

  return (
    <div className="app-shell">
      <AppSidebar page={ledger.page} onNavigate={ledger.setPage} />
      <main className="main">
        <AppHeader
          page={ledger.page}
          connected={isSupabaseConfigured}
          onAdd={ledger.openNewTransaction}
          onSignOut={signOut}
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
          categories={categories}
          onFormChange={ledger.setForm}
          onClose={() => ledger.setModal(false)}
          onSubmit={ledger.saveTransaction}
          onAddPerson={ledger.addPersonFromModal}
        />
      )}
    </div>
  );
}
