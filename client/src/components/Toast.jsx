import { CheckCircle2 } from 'lucide-react';
export default function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-3 text-sm font-medium text-white shadow-lg" role="status">
      <CheckCircle2 size={18} /> {message}
    </div>
  );
}
