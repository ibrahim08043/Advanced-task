import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListNotifications, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { wsManager, type WsStatus, type WsNotification } from "@/services/websocket";

interface NotificationContextType {
  notifications: WsNotification[];
  unreadCount: number;
  connectionStatus: WsStatus;
  markAllRead: () => void;
  clearAll: () => void;
  toggleRead: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

function playPing() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Audio not available
  }
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [notifications, setNotifications] = useState<WsNotification[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<WsStatus>("disconnected");
  const initialized = useRef(false);

  const { data: history } = useListNotifications();

  useEffect(() => {
    if (history && !initialized.current) {
      initialized.current = true;
      setNotifications(history as unknown as WsNotification[]);
    }
  }, [history]);

  const handleNotification = useCallback((n: WsNotification) => {
    setNotifications((prev) => [n, ...prev].slice(0, 50));
    playPing();
    queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
  }, [queryClient]);

  const handleStatusChange = useCallback((s: WsStatus) => {
    setConnectionStatus(s);
  }, []);

  useEffect(() => {
    wsManager.onNotification(handleNotification);
    wsManager.onStatusChange(handleStatusChange);
    wsManager.connect();
    return () => {
      wsManager.removeListener(handleNotification);
      wsManager.removeListener(handleStatusChange);
      wsManager.disconnect();
    };
  }, [handleNotification, handleStatusChange]);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  const toggleRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, connectionStatus, markAllRead, clearAll, toggleRead }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used inside NotificationProvider");
  return ctx;
}
