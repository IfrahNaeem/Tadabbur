"use client";

import * as Toast from "@radix-ui/react-toast";
import { X } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/utils";

type ToastVariant = "default" | "success" | "error";

type ToastMessage = {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
};

type ToastContextValue = {
  toast: (options: {
    title: string;
    description?: string;
    variant?: ToastVariant;
  }) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToasterProvider");
  return ctx;
}

export function ToasterProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback(
    ({
      title,
      description,
      variant = "default",
    }: {
      title: string;
      description?: string;
      variant?: ToastVariant;
    }) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, title, description, variant }]);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      <Toast.Provider swipeDirection="right" duration={4000}>
        {children}
        {toasts.map(({ id, title, description, variant }) => (
          <Toast.Root
            key={id}
            className={cn(
              "group pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-lg border p-4 shadow-lg",
              variant === "error" && "border-red-200 bg-red-50",
              variant === "success" && "border-green-200 bg-green-50",
              variant === "default" && "border-cream-dark bg-white"
            )}
            onOpenChange={(open) => {
              if (!open) removeToast(id);
            }}
          >
            <div className="flex-1 space-y-1">
              <Toast.Title className="text-sm font-semibold text-navy">
                {title}
              </Toast.Title>
              {description && (
                <Toast.Description className="text-sm text-navy-light">
                  {description}
                </Toast.Description>
              )}
            </div>
            <Toast.Close className="rounded-md p-1 text-navy-light hover:bg-cream-dark hover:text-navy transition-colors">
              <X className="h-4 w-4" />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport className="fixed bottom-4 right-4 z-[100] flex max-h-screen w-full flex-col gap-2 p-4 outline-none md:max-w-[420px]" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

/** @deprecated Use ToasterProvider */
export const Toaster = ToasterProvider;
