import { useState } from 'react';
import { ArrowLeft, BookOpen, Eye, EyeOff, LockKeyhole, Mail, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';

type AuthMode = 'login' | 'signup';

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setMessage('');
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!supabase) {
      setError('اتصال Supabase تنظیم نشده است. مقادیر فایل .env را بررسی کن.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('تکرار رمز عبور با رمز عبور یکسان نیست.');
      return;
    }
    if (password.length < 6) {
      setError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    setBusy(true);
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({ email: email.trim(), password });
    setBusy(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }
    if (mode === 'signup' && !result.data.session) {
      setMessage('حساب کاربری ساخته شد. برای فعال‌سازی، ایمیل تأییدی که برایت ارسال شده را باز کن.');
    }
  };

  return <main className="auth-page" dir="rtl">
    <section className="auth-card">
      <div className="auth-brand"><span className="auth-brand-mark"><BookOpen size={24} /></span><div><strong>دفتر حساب</strong><small>مدیریت ساده و دقیق امور مالی</small></div></div>
      <div className="auth-heading"><span className="auth-kicker">خوش آمدی</span><h1>{mode === 'login' ? 'وارد حساب خودت شو' : 'حساب کاربری بساز'}</h1><p>{mode === 'login' ? 'برای مشاهده و مدیریت اطلاعات مالی وارد شو.' : 'برای شروع، اطلاعات زیر را وارد کن.'}</p></div>
      <div className="auth-tabs"><button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>ورود</button><button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>ثبت‌نام</button></div>
      <form className="auth-form" onSubmit={submit}>
        <label>ایمیل<div className="auth-input"><Mail size={18} /><input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" autoComplete="email" required dir="ltr" /></div></label>
        <label>رمز عبور<div className="auth-input"><LockKeyhole size={18} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="حداقل ۶ کاراکتر" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} dir="ltr" /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
        {mode === 'signup' && <label>تکرار رمز عبور<div className="auth-input"><LockKeyhole size={18} /><input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="رمز عبور را دوباره وارد کن" autoComplete="new-password" required minLength={6} dir="ltr" /></div></label>}
        {error && <div className="auth-feedback error">{error}</div>}
        {message && <div className="auth-feedback success">{message}</div>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'در حال انجام…' : mode === 'login' ? 'ورود به دفتر حساب' : 'ساخت حساب کاربری'} <ArrowLeft size={18} /></button>
      </form>
      <div className="auth-switch">{mode === 'login' ? <>حساب نداری؟ <button type="button" onClick={() => switchMode('signup')}>ثبت‌نام کن <UserPlus size={14} /></button></> : <>قبلاً ثبت‌نام کردی؟ <button type="button" onClick={() => switchMode('login')}>وارد شو</button></>}</div>
      <p className="auth-footnote">اطلاعات مالی تو به حساب کاربری خودت متصل است.</p>
    </section>
  </main>;
}
