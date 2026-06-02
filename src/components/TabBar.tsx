import { Plus, X } from 'lucide-react';
import { useStore } from '../store';
import { methodColor } from './methodColor';

export function TabBar() {
  const tabs = useStore((s) => s.tabs);
  const activeTabId = useStore((s) => s.activeTabId);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const closeTab = useStore((s) => s.closeTab);
  const newTab = useStore((s) => s.newTab);

  if (tabs.length === 0) {
    return <div className="h-10 border-b border-border bg-panel" />;
  }

  return (
    <div className="h-10 flex items-stretch border-b border-border bg-panel overflow-x-auto">
      {tabs.map((tab) => {
        const active = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`group relative flex items-center gap-2 pl-3 pr-2 border-r border-border cursor-pointer min-w-[150px] max-w-[210px] transition-colors ${
              active ? 'bg-bg' : 'hover:bg-panel2 text-muted'
            }`}
          >
            {active && (
              <span className="absolute inset-x-0 top-0 h-[2px] bg-accent" />
            )}
            <span
              className="text-[9.5px] font-bold tracking-wide shrink-0"
              style={{ color: methodColor(tab.request.method) }}
            >
              {tab.request.method}
            </span>
            <span className="flex-1 truncate text-xs">{tab.name}</span>
            <button
              className="shrink-0 w-5 h-5 flex items-center justify-center rounded-md text-faint hover:text-text hover:bg-panel2"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              title="Close tab"
            >
              {tab.dirty ? (
                <>
                  <span className="block w-1.5 h-1.5 rounded-full bg-accent group-hover:hidden" />
                  <X size={13} className="hidden group-hover:block" />
                </>
              ) : (
                <X size={13} />
              )}
            </button>
          </div>
        );
      })}
      <button
        onClick={() => newTab()}
        className="px-3 text-muted hover:text-text hover:bg-panel2 transition-colors"
        title="New request"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
