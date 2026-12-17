import { useState } from 'react';
import { type ActiveTab, Header } from './components/Header';
import { KnightsTourModule } from './components/knights-tour/KnightsTourModule';
import { LmisModule } from './components/lmis/LmisModule';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('lmis');

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <Header activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'lmis' ? <LmisModule /> : <KnightsTourModule />}
      </main>
    </div>
  );
}

export default App;
