"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
  visible: boolean;
  dying: boolean;
}

const ToastCtx = createContext<{ show: (message: string, type?: ToastType) => void }>({
  show: () => {},
});

export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((message: string, type: ToastType = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type, visible: false, dying: false }]);
    // Trigger enter animation on next tick
    setTimeout(() => setToasts((prev) => prev.map((t) => t.id === id ? { ...t, visible: true } : t)), 10);
    // Start exit animation 300ms before removal
    setTimeout(() => setToasts((prev) => prev.map((t) => t.id === id ? { ...t, dying: true } : t)), 3200);
    // Remove from DOM
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const colorMap: Record<ToastType, string> = {
    success: "bg-green-600",
    error: "bg-red-600",
    info: "bg-blue-600",
  };

  const iconMap: Record<ToastType, string> = {
    success: "✓",
    error: "✕",
    info: "ℹ",
  };

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm font-medium text-white pointer-events-auto transition-all duration-300 ease-out ${colorMap[t.type]} ${
              t.dying
                ? "opacity-0 translate-y-2"
                : t.visible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-2"
            }`}
          >
            <span className="text-base font-bold">{iconMap[t.type]}</span>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
