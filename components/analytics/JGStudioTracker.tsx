"use client";

import { useEffect } from "react";

export default function JGStudioTracker() {
  useEffect(() => {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    if (sessionStorage.getItem("rf_visited")) return;

    const timer = setTimeout(() => {
      try {
        const email = "rival.app.official@gmail.com";
        const key = "sb_publishable_SAujRd5vtbNvHU4pxJj5Kw_iEvTbs8w";
        const baseUrl = "https://qxgfijtibracrrlhceeo.supabase.co/rest/v1";
        const queryUrl = `${baseUrl}/proyectos?cliente_email=eq.${encodeURIComponent(email)}`;

        fetch(`${queryUrl}&select=visitas`, {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
        })
          .then((res) => res.json())
          .then((data) => {
            const actual = parseInt(data?.[0]?.visitas || "0", 10);
            return fetch(queryUrl, {
              method: "PATCH",
              headers: {
                apikey: key,
                Authorization: `Bearer ${key}`,
                "Content-Type": "application/json",
                Prefer: "return=minimal",
              },
              body: JSON.stringify({ visitas: String(actual + 1) }),
            });
          })
          .then(() => {
            sessionStorage.setItem("rf_visited", "true");
          })
          .catch(() => {});
      } catch {}
    }, 3500);

    return () => clearTimeout(timer);
  }, []);

  return null;
}
