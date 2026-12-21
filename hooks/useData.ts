"use client";
import { useState, useEffect } from "react";
import { toast } from "sonner";
export function useData<T>(fetcher: () => Promise<T>) {
  const [data, set] = useState<T>();
  useEffect(() => {
    let live = true;
    fetcher()
      .then((v) => {
        if (live) set(v);
      })
      .catch(() => toast.error("Unable to load data"));
    return () => {
      live = false;
    };
  }, [fetcher]);
  return data;
}
