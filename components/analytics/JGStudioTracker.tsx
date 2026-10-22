"use client";

import { useEffect } from "react";

export default function JGStudioTracker() {
  useEffect(() => {
    if (typeof window === "undefined" || !window.sessionStorage) return;

    try {
      if (!sessionStorage.getItem("rf_visited")) {
        const email = "rival.app.official@gmail.com";
        const key = "sb_publishable_SAujRd5vtbNvHU4pxJj5Kw_iEvTbs8w";
        const baseUrl = "https://qxgfijtibracrrlhceeo.supabase.co/rest/v1";
        const queryUrl = `${baseUrl}/proyectos?cliente_email=eq.${encodeURIComponent(email)}`;

        // La función RPC incrementar_visita_rival_fit no existe en el proyecto de
        // analítica (devolvía 404 en cada visita): se usa directamente SELECT + PATCH.
        fetch(`${queryUrl}&select=visitas`, {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
        })
          .then((res) => res.json())
          .then((data) => {
            const actual = parseInt(data[0]?.visitas || "0", 10);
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
            console.log("[JGStudio Tracker] Visita registrada (REST)");
          })
          .catch((err) => console.error("[JGStudio Error]:", err));
      }
    } catch (e) {
      console.error("[JGStudio Tracker] Error general:", e);
    }
  }, []);

  return null;
}
