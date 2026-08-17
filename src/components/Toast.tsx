export function Toast({ mensagem }: { mensagem: string | null }) {
  if (!mensagem) return null;
  return (
    <div
      role="status"
      className="fixed bottom-5.5 left-1/2 z-[9999] -translate-x-1/2 rounded-lg bg-ink px-4.5 py-2.5 font-[family-name:var(--font-data)] text-xs tracking-wider text-[#EAF1F4] shadow-[0_6px_24px_rgba(14,22,32,0.25)]"
    >
      {mensagem}
    </div>
  );
}
