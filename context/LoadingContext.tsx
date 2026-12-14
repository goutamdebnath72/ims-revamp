"use client";

import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

export interface LoadingContextValue {
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

const LoadingContext = createContext<LoadingContextValue>({
  isLoading: false,
  setIsLoading: () => {},
});

export const useLoading = () => useContext(LoadingContext);

/** The loading mark never stays on longer than this without being asked again: whatever set it (a page, a navigation that did not happen, a request that never answered), the screen comes back by itself. */
export const LOADING_FAILSAFE_MS = 45000;

export const LoadingProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    setIsLoading(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!isLoading) return;
    const timer = window.setTimeout(() => setIsLoading(false), LOADING_FAILSAFE_MS);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  const value = useMemo(() => ({ isLoading, setIsLoading }), [isLoading]);

  return (
    <LoadingContext.Provider value={value}>
      {isLoading && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden bg-primary-500/20"
        >
          <div className="h-full w-1/2 animate-[sweep_1.1s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-primary-400 to-transparent" />
        </div>
      )}
      {children}
    </LoadingContext.Provider>
  );
};
