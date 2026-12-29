import { X } from 'lucide-react';
export default function ErrorBanner({ message, onClose }: { message: string; onClose: () => void }) {
  if (!message) return null;
  return <div className="error-banner">{message}<button onClick={onClose} aria-label="بستن پیام"><X size={16} /></button></div>;
}
