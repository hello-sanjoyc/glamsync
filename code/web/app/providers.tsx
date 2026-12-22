"use client";

import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import { AnalyticsEvents } from "@/components/AnalyticsEvents";
import { ApiRequestError } from "@/lib/api-client";
import { initApiInterceptors } from "@/lib/api-interceptors";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
    },
    mutationCache: new MutationCache({
      // Fallback: catches non-Axios errors that the interceptor didn't handle
      onError(error) {
        if (error instanceof ApiRequestError) return; // already toasted by interceptor
        const msg =
          error instanceof Error ? error.message : "Something went wrong.";
        toast.error(msg);
      },
    }),
  });
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(makeQueryClient);

  useEffect(() => {
    initApiInterceptors();
  }, []);

  return (
    <QueryClientProvider client={client}>
      <AnalyticsEvents />
      {children}
      <ToastContainer
        position="bottom-right"
        autoClose={3500}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable={false}
        theme="light"
        limit={4}
      />
    </QueryClientProvider>
  );
}
