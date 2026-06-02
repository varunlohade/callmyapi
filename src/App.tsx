import { useState } from 'react';
import { Plus, Terminal } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { RequestEditor } from './components/RequestEditor';
import { ResponseViewer } from './components/ResponseViewer';
import { CurlImportModal } from './components/CurlImportModal';
import { Logo } from './components/Logo';
import { useStore } from './store';

export default function App() {
  const activeTab = useStore((s) => s.tabs.find((t) => t.id === s.activeTabId) ?? null);
  const newTab = useStore((s) => s.newTab);
  const [curlOpen, setCurlOpen] = useState(false);

  return (
    <div className="h-full flex flex-col bg-bg text-text">
      <header className="h-12 pl-4 pr-3 flex items-center gap-3 border-b border-border bg-panel">
        <Logo />
        <div className="flex-1" />
        <button
          onClick={() => setCurlOpen(true)}
          className="h-8 px-3 rounded-lg bg-accent-tint text-text text-xs font-medium flex items-center gap-1.5 hover:bg-accent transition-colors"
          title="Create a request by pasting a cURL command"
        >
          <Terminal size={14} />
          Paste cURL
        </button>
      </header>

      <div className="flex-1 flex min-h-0">
        <Sidebar onPasteCurl={() => setCurlOpen(true)} />
        <main className="flex-1 flex flex-col min-w-0">
          <TabBar />
          {activeTab ? (
            <>
              <RequestEditor tab={activeTab} />
              <ResponseViewer tab={activeTab} />
            </>
          ) : (
            <EmptyState onNew={newTab} onPasteCurl={() => setCurlOpen(true)} />
          )}
        </main>
      </div>

      {curlOpen && <CurlImportModal onClose={() => setCurlOpen(false)} />}
    </div>
  );
}

function EmptyState({
  onNew,
  onPasteCurl,
}: {
  onNew: () => void;
  onPasteCurl: () => void;
}) {
  return (
    <div className="flex-1 flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <div className="mx-auto mb-5 w-14 h-14 rounded-2xl bg-accent-tint flex items-center justify-center">
          <Logo iconOnly size={28} />
        </div>
        <h1 className="text-[19px] font-semibold tracking-tight">
          Make your first call
        </h1>
        <p className="mt-1.5 text-[13px] text-muted leading-relaxed">
          Start a fresh request, or paste a cURL command and we'll build it for
          you — method, headers, body and all.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            onClick={onNew}
            className="h-9 px-4 rounded-lg bg-accent text-text text-xs font-semibold flex items-center gap-1.5 hover:bg-accent-hover transition-colors"
          >
            <Plus size={15} />
            New request
          </button>
          <button
            onClick={onPasteCurl}
            className="h-9 px-4 rounded-lg bg-bg border border-border text-text text-xs font-medium flex items-center gap-1.5 hover:bg-panel2 transition-colors"
          >
            <Terminal size={14} />
            Paste cURL
          </button>
        </div>
      </div>
    </div>
  );
}
