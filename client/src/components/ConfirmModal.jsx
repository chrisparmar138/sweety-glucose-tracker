export default function ConfirmModal({ open, message, onConfirm, onCancel, busy }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="alertdialog" aria-modal="true" aria-label="Confirm deletion">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-[#0f2a3d]">Delete reading?</h2>
        <p className="mt-2 text-sm text-slate-600">{message || 'This reading will be permanently deleted.'}</p>
        <div className="mt-6 flex gap-3">
          <button onClick={onConfirm} disabled={busy} className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">{busy ? 'Deleting…' : 'Delete'}</button>
          <button onClick={onCancel} disabled={busy} className="btn-secondary flex-1">Cancel</button>
        </div>
      </div>
    </div>
  );
}
