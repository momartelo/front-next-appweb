import { kv } from "@vercel/kv";
import { cache } from "react";
import fallbackData from "../../../public/data/combustibles-mdp.json";

export const KV_COMBUSTIBLES_KEY = "combustibles_mdp_historico";

const BANDERAS = ["ypf", "shell", "axion", "puma"];
const CAMPOS = ["super", "premium", "gasoil", "gasoilPremium"];

export function tieneKV() {
  return Boolean(
    process.env.KV_REST_API_URL &&
    process.env.KV_REST_API_TOKEN &&
    process.env.KV_REST_API_URL.startsWith("https://"),
  );
}

function normalizarStore(data) {
  const historicoOrdenado = [
    ...(Array.isArray(data?.historico) ? data.historico : []),
  ].sort((a, b) =>
    String(a?.fecha || "").localeCompare(String(b?.fecha || "")),
  );

  return {
    ciudad: data?.ciudad || "Mar del Plata",
    historico: historicoOrdenado,
  };
}

export const getCombustiblesHistorico = cache(async () => {
  if (tieneKV()) {
    try {
      const stored = await kv.get(KV_COMBUSTIBLES_KEY);
      if (
        stored &&
        Array.isArray(stored.historico) &&
        stored.historico.length > 0
      ) {
        return normalizarStore(stored);
      }
    } catch {
      // Fallback silencioso al JSON local
    }
  }

  return normalizarStore(fallbackData);
});

export function obtenerEstadoBanderas(historico = []) {
  const ordenados = [...(Array.isArray(historico) ? historico : [])].sort(
    (a, b) => String(a?.fecha || "").localeCompare(String(b?.fecha || "")),
  );

  const actualPorBandera = {};
  const anteriorPorBandera = {};

  for (const bandera of BANDERAS) {
    let actual = null;
    let anterior = null;

    for (const registro of ordenados) {
      const raw = registro?.banderas?.[bandera];
      if (!raw || typeof raw !== "object") continue;

      const tienePrecio = CAMPOS.some(
        (c) => raw[c] !== undefined && raw[c] !== null && raw[c] !== "",
      );
      if (!tienePrecio) continue;

      const entrada = {
        super: raw.super ?? null,
        premium: raw.premium ?? null,
        gasoil: raw.gasoil ?? null,
        gasoilPremium: raw.gasoilPremium ?? null,
        fecha: raw.fecha || registro.fecha,
      };

      const cambioPrecio =
        !actual || CAMPOS.some((c) => Number(entrada[c]) !== Number(actual[c]));

      if (cambioPrecio) {
        anterior = actual;
        actual = {
          ...entrada,
          fecha: raw.fecha || registro.fecha,
        };
      } else if (raw.fecha) {
        // Solo actualiza fecha si se especificó explícitamente en la bandera
        actual = { ...actual, fecha: raw.fecha };
      }
    }

    actualPorBandera[bandera] = actual;
    anteriorPorBandera[bandera] = anterior;
  }

  return {
    actualPorBandera,
    anteriorPorBandera,
    ultimaFechaGeneral: ordenados.at(-1)?.fecha ?? null,
  };
}
