export type ActiveTab = 'lmis' | 'knights-tour';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function Header({ activeTab, onSelectTab }: HeaderProps) {
  return (
    <header className="border-b border-[#e2e8f0] bg-[#ffffff]">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#0f172a]">
            Praktikum Teori Graf (EF234304)
          </h1>
          <p className="text-sm text-[#475569]">
            Naswan Nashir Ramadhan — 5025231246 (Kelompok 18)
          </p>
        </div>

        <nav
          aria-label="Navigasi Modul Praktikum"
          className="inline-flex rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-1"
        >
          <button
            type="button"
            onClick={() => onSelectTab('lmis')}
            className={`cursor-pointer rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
              activeTab === 'lmis'
                ? 'bg-[#1e3a5f] text-white'
                : 'text-[#334155] hover:bg-[#e2e8f0]/60'
            }`}
          >
            Praktikum 1 — LMIS
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('knights-tour')}
            className={`cursor-pointer rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
              activeTab === 'knights-tour'
                ? 'bg-[#1e3a5f] text-white'
                : 'text-[#334155] hover:bg-[#e2e8f0]/60'
            }`}
          >
            Praktikum 2 — Knight&apos;s Tour
          </button>
        </nav>
      </div>
    </header>
  );
}
