import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Upload,
  Plus,
  Trash2,
  Folder,
  Terminal,
} from 'lucide-react';
import { useStore } from '../store';
import { Collection, CollectionItem } from '../types';
import { parsePostmanCollection } from '../lib/postman';
import { methodColor } from './methodColor';

export function Sidebar({ onPasteCurl }: { onPasteCurl: () => void }) {
  const collections = useStore((s) => s.collections);
  const addCollection = useStore((s) => s.addCollection);
  const importCollection = useStore((s) => s.importCollection);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImport = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        const collection = parsePostmanCollection(json);
        importCollection(collection);
      } catch (err) {
        alert(
          `Failed to import "${file.name}": ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <aside className="w-72 bg-panel border-r border-border flex flex-col min-h-0">
      <div className="p-2.5 flex items-center gap-1.5">
        <button
          className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-lg bg-bg border border-border hover:bg-panel2 text-xs font-medium transition-colors"
          onClick={() => {
            const name = prompt('Collection name?');
            if (name) addCollection(name);
          }}
          title="New collection"
        >
          <FolderPlus size={14} className="text-muted" /> New
        </button>
        <button
          className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-lg bg-bg border border-border hover:bg-panel2 text-xs font-medium transition-colors"
          onClick={() => fileRef.current?.click()}
          title="Import Postman collection JSON"
        >
          <Upload size={14} className="text-muted" /> Import
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          multiple
          className="hidden"
          onChange={(e) => handleImport(e.target.files)}
        />
      </div>

      <div className="px-2.5 pb-2.5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-faint px-1 pb-1.5">
          Collections
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-3">
        {collections.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs text-muted leading-relaxed">
              No collections yet. Create one, import a Postman export, or paste a
              cURL to start.
            </p>
            <button
              onClick={onPasteCurl}
              className="mt-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-accent-tint text-text text-xs font-medium hover:bg-accent transition-colors"
            >
              <Terminal size={13} /> Paste cURL
            </button>
          </div>
        ) : (
          collections.map((c) => <CollectionNode key={c.id} collection={c} />)
        )}
      </div>
    </aside>
  );
}

function CollectionNode({ collection }: { collection: Collection }) {
  const [open, setOpen] = useState(true);
  const deleteCollection = useStore((s) => s.deleteCollection);
  const addRequestToCollection = useStore((s) => s.addRequestToCollection);

  return (
    <div className="select-none px-1.5">
      <div
        className="group h-8 px-1.5 rounded-lg flex items-center gap-1 hover:bg-panel2 cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <span className="text-faint">
          {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>
        <Folder size={14} className="text-muted" />
        <span className="flex-1 truncate text-[13px] font-medium ml-0.5">
          {collection.name}
        </span>
        <button
          className="opacity-0 group-hover:opacity-100 text-muted hover:text-text p-1 rounded hover:bg-border/60"
          title="Add request"
          onClick={(e) => {
            e.stopPropagation();
            const name = prompt('Request name?', 'New request');
            if (name) addRequestToCollection(collection.id, name);
          }}
        >
          <Plus size={13} />
        </button>
        <button
          className="opacity-0 group-hover:opacity-100 text-muted hover:text-delete p-1 rounded hover:bg-border/60"
          title="Delete collection"
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Delete collection "${collection.name}"?`)) {
              deleteCollection(collection.id);
            }
          }}
        >
          <Trash2 size={12} />
        </button>
      </div>
      {open && (
        <div className="ml-3.5 border-l border-border pl-0.5">
          {collection.items.length === 0 ? (
            <div className="pl-3 py-1.5 text-xs text-faint italic">empty</div>
          ) : (
            collection.items.map((item) => (
              <ItemNode
                key={item.id}
                item={item}
                collectionId={collection.id}
                depth={0}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ItemNode({
  item,
  collectionId,
  depth,
}: {
  item: CollectionItem;
  collectionId: string;
  depth: number;
}) {
  const [open, setOpen] = useState(true);
  const openRequest = useStore((s) => s.openRequest);
  const deleteItem = useStore((s) => s.deleteItem);
  const active = useStore(
    (s) =>
      item.type === 'request' &&
      s.tabs.some((t) => t.id === s.activeTabId && t.sourceId === item.id),
  );

  if (item.type === 'folder') {
    return (
      <div>
        <div
          className="group h-7 pl-1 pr-1.5 rounded-lg flex items-center gap-1 hover:bg-panel2 cursor-pointer"
          onClick={() => setOpen(!open)}
        >
          <span className="text-faint">
            {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </span>
          <Folder size={12} className="text-faint" />
          <span className="flex-1 truncate text-xs ml-0.5">{item.name}</span>
          <button
            className="opacity-0 group-hover:opacity-100 text-muted hover:text-delete p-1 rounded hover:bg-border/60"
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Delete folder "${item.name}"?`)) {
                deleteItem(collectionId, item.id);
              }
            }}
          >
            <Trash2 size={10} />
          </button>
        </div>
        {open && (
          <div className="ml-3.5 border-l border-border pl-0.5">
            {item.items.map((sub) => (
              <ItemNode
                key={sub.id}
                item={sub}
                collectionId={collectionId}
                depth={depth + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`group h-7 pl-1.5 pr-1.5 rounded-lg flex items-center gap-2 cursor-pointer transition-colors ${
        active ? 'bg-accent-tint' : 'hover:bg-panel2'
      }`}
      onClick={() => openRequest(collectionId, item)}
    >
      <span
        className="text-[9.5px] font-bold tracking-wide w-9 text-right shrink-0"
        style={{ color: methodColor(item.request.method) }}
      >
        {item.request.method}
      </span>
      <span className="flex-1 truncate text-xs">{item.name}</span>
      <button
        className="opacity-0 group-hover:opacity-100 text-muted hover:text-delete p-1 rounded hover:bg-border/60"
        onClick={(e) => {
          e.stopPropagation();
          if (confirm(`Delete "${item.name}"?`)) {
            deleteItem(collectionId, item.id);
          }
        }}
      >
        <Trash2 size={10} />
      </button>
    </div>
  );
}
