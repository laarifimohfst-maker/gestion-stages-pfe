import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';

interface Notice {
  id: number;
  message: string;
  tone: 'success' | 'error';
}
const NotificationContext = createContext<(message: string, tone?: Notice['tone']) => void>(
  () => undefined,
);
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const sequence = useRef(0);
  const notify = useCallback((message: string, tone: Notice['tone'] = 'success') => {
    const id = ++sequence.current;
    setNotices((current) => [...current.slice(-3), { id, message, tone }]);
    window.setTimeout(
      () => setNotices((current) => current.filter((notice) => notice.id !== id)),
      6000,
    );
  }, []);
  return (
    <NotificationContext.Provider value={notify}>
      {children}
      <div className="notifications" aria-label="Notifications">
        {notices.map((notice) => (
          <div
            key={notice.id}
            className={`notice ${notice.tone}`}
            role={notice.tone === 'error' ? 'alert' : 'status'}
          >
            {notice.tone === 'success' ? <CheckCircle2 size={20} /> : <CircleAlert size={20} />}
            <span>{notice.message}</span>
            <button
              className="icon-button"
              aria-label="Fermer la notification"
              onClick={() => setNotices((current) => current.filter((n) => n.id !== notice.id))}
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
}
// eslint-disable-next-line react-refresh/only-export-components
export const useNotify = () => useContext(NotificationContext);
