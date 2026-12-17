import {Heart, Home, Library, PlusCircle, Settings} from 'lucide-react';
import {TabId} from '../types/music';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: {id: TabId; label: string; icon: typeof Home}[] = [
  {id: 'home', label: 'Home', icon: Home},
  {id: 'library', label: 'Library', icon: Library},
  {id: 'add', label: 'Add', icon: PlusCircle},
  {id: 'favorites', label: 'Favorites', icon: Heart},
  {id: 'settings', label: 'Settings', icon: Settings},
];

export function BottomNav({activeTab, onSelectTab}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 h-[52px] bg-white/92 dark:bg-[#0E0E12]/92 backdrop-blur-md border-t border-black/8 dark:border-white/8"
    >
      <div className="max-w-5xl mx-auto h-full grid grid-cols-5 items-center px-1">
        {NAV_ITEMS.map(({id, label, icon: Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E] ${
                isActive
                  ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                  : 'text-neutral-500 dark:text-[#9A9AA6] hover:text-neutral-900 dark:hover:text-[#F4F4F6]'
              }`}
            >
              <Icon
                size={20}
                strokeWidth={isActive ? 2.2 : 1.75}
                fill={id === 'favorites' && isActive ? 'currentColor' : 'none'}
              />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap shrink-0">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
