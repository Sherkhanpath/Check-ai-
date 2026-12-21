"use client";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";

export function useData<T>(fetcher: () => Promise<T>) {
  const [data, set] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    setLoading(true);
    fetcher()
      .then((v) => {
        if (live) {
          set(v);
          setError(undefined);
        }
      })
      .catch((err: unknown) => {
        const message =
          err instanceof ApiError ? err.message : "Unable to load data";
        if (live) setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [fetcher]);
  return { data, error, loading };
}
