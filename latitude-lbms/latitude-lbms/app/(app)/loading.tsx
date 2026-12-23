export default function Loading() {
  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[var(--border)] border-t-teal" />
        <span className="text-[12.5px] font-semibold text-ink-3">Memuat…</span>
      </div>
    </div>
  );
}
