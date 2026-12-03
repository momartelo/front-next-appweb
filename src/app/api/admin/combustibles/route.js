import { kv } from "@vercel/kv";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { KV_COMBUSTIBLES_KEY, tieneKV } from "../../../lib/combustibles";

const BANDERAS_KEYS = ["ypf", "shell", "axion", "puma"];
const PRODUCTOS_KEYS = ["super", "premium", "gasoil", "gasoilPremium"];

const COMBUSTIBLES_JSON_PATH = path.join(
  process.cwd(),
  "public",
  "data",
  "combustibles-mdp.json",
);

function ordenarHistorico(historico = []) {
  return [...(Array.isArray(historico) ? historico : [])].sort((a, b) =>
    String(a?.fecha || "").localeCompare(String(b?.fecha || "")),
  );
}

function mergeBanderasConHistorial(
  prevBanderas = {},
  incomingBanderas = {},
  fechaCarga,
  fechaRegistroPrevio = null,
) {
  const resultado = {};

  for (const bandera of BANDERAS_KEYS) {
    const prev = prevBanderas[bandera] ?? {};
    const fechaBasePrevia = prev.fecha || fechaRegistroPrevio || fechaCarga;
    const next = incomingBanderas[bandera];

    if (!next || typeof next !== "object") {
      resultado[bandera] = {
        ...prev,
        fecha: fechaBasePrevia,
      };
      continue;
    }

    const huboCambioPrecio = PRODUCTOS_KEYS.some((campo) => {
      const tieneValorNuevo =
        next[campo] !== undefined && next[campo] !== null && next[campo] !== "";
      if (!tieneValorNuevo) return false;

      const valorPrevio =
        prev[campo] !== undefined && prev[campo] !== null && prev[campo] !== ""
          ? Number(prev[campo])
          : null;

      return Number(next[campo]) !== valorPrevio;
    });

    const merged = { ...prev };
    for (const campo of PRODUCTOS_KEYS) {
      if (
        next[campo] !== undefined &&
        next[campo] !== null &&
        next[campo] !== ""
      ) {
        merged[campo] = Number(next[campo]);
      }
    }

    if (huboCambioPrecio) {
      merged.fecha = fechaCarga;
    } else {
      merged.fecha = prev.fecha || fechaRegistroPrevio || fechaCarga;
    }

    resultado[bandera] = merged;
  }

  return resultado;
}

function leerFallbackLocal() {
  try {
    if (fs.existsSync(COMBUSTIBLES_JSON_PATH)) {
      const raw = fs.readFileSync(COMBUSTIBLES_JSON_PATH, "utf8");
      const parsed = JSON.parse(raw);
      return {
        ciudad: parsed?.ciudad || "Mar del Plata",
        historico: ordenarHistorico(parsed?.historico),
      };
    }
  } catch (fsReadError) {
    console.error("[Error leyendo JSON local]:", fsReadError);
  }

  return {
    ciudad: "Mar del Plata",
    historico: [],
  };
}

async function leerStoreActual() {
  if (tieneKV()) {
    try {
      const stored = await kv.get(KV_COMBUSTIBLES_KEY);
      if (stored && Array.isArray(stored.historico)) {
        return {
          ciudad: stored.ciudad || "Mar del Plata",
          historico: ordenarHistorico(stored.historico),
        };
      }
    } catch (kvReadError) {
      console.error("[KV get error]:", kvReadError);
    }
  }

  return leerFallbackLocal();
}

export async function GET() {
  const data = await leerStoreActual();
  return NextResponse.json(data);
}

export async function POST(req) {
  try {
    const body = await req.json();
    const adminPassword = (
      process.env.ADMIN_PASSWORD ||
      process.env.ADMIN_PANEL_PASS ||
      ""
    ).trim();
    const passwordRecibida =
      typeof body?.password === "string" ? body.password.trim() : "";

    if (!adminPassword || passwordRecibida !== adminPassword) {
      return NextResponse.json(
        { error: "Contraseña incorrecta" },
        { status: 401 },
      );
    }

    const ultimoDelEditor = Array.isArray(body?.data?.historico)
      ? ordenarHistorico(body.data.historico).at(-1)
      : null;

    const fechaRaw = body?.fecha || ultimoDelEditor?.fecha;
    const banderasRaw = body?.banderas || ultimoDelEditor?.banderas;

    if (!fechaRaw || !banderasRaw || typeof banderasRaw !== "object") {
      return NextResponse.json(
        { error: "Faltan datos obligatorios (fecha y banderas)" },
        { status: 400 },
      );
    }

    const fechaNormalizada = String(fechaRaw).slice(0, 10);
    const storeActual = await leerStoreActual();

    const historialBase = Array.isArray(body?.data?.historico)
      ? ordenarHistorico(body.data.historico)
      : storeActual.historico;

    // Tomamos el último registro estrictamente anterior a `fechaNormalizada`
    // (priorizando el store previo para no perder la fecha real de las banderas sin cambios)
    const candidatosPrevios = ordenarHistorico([
      ...storeActual.historico.filter((item) => item.fecha < fechaNormalizada),
      ...historialBase.filter((item) => item.fecha < fechaNormalizada),
    ]);

    const registroPrevio = candidatosPrevios.at(-1);

    const banderasCompletas = mergeBanderasConHistorial(
      registroPrevio?.banderas,
      banderasRaw,
      fechaNormalizada,
      registroPrevio?.fecha || null,
    );

    const nuevoRegistro = {
      fecha: fechaNormalizada,
      banderas: banderasCompletas,
    };

    const sinMismaFecha = historialBase.filter(
      (item) => item.fecha !== fechaNormalizada,
    );

    const nuevoHistorico = ordenarHistorico([...sinMismaFecha, nuevoRegistro]);

    const payloadFinal = {
      ciudad: body?.data?.ciudad || storeActual.ciudad || "Mar del Plata",
      historico: nuevoHistorico,
    };

    let kvSaved = false;
    if (tieneKV()) {
      try {
        await kv.set(KV_COMBUSTIBLES_KEY, payloadFinal);
        kvSaved = true;
      } catch (kvSetError) {
        console.error("[KV set error]:", kvSetError);
      }
    }

    let localSaved = false;
    if (process.env.NODE_ENV !== "production") {
      fs.mkdirSync(path.dirname(COMBUSTIBLES_JSON_PATH), { recursive: true });
      fs.writeFileSync(
        COMBUSTIBLES_JSON_PATH,
        JSON.stringify(payloadFinal, null, 2),
        "utf8",
      );
      localSaved = true;
    }

    if (process.env.NODE_ENV === "production" && !kvSaved) {
      return NextResponse.json(
        { error: "No se pudo guardar en Vercel KV" },
        { status: 500 },
      );
    }

    revalidatePath("/");

    return NextResponse.json({
      ok: true,
      totalRegistros: nuevoHistorico.length,
      ultimoRegistro: nuevoRegistro,
      kvSaved,
      localSaved,
    });
  } catch (error) {
    console.error("[POST /api/admin/combustibles error]:", error);
    return NextResponse.json(
      { error: error?.message || "Error interno al guardar" },
      { status: 500 },
    );
  }
}
// Falta agregar ADMIN_PASSWORD=tuPasswordSegura  en pagina de VERCEL => Project → Settings → Environment Variables

//-----------------------------------------------------------------
// import { kv } from "@vercel/kv";
// import { NextResponse } from "next/server";

// function unauthorized() {
//   return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// }

// // 👉 GET - traer overrides (sin password)
// export async function GET() {
//   try {
//     const data = await kv.get("combustibles_overrides");
//     return NextResponse.json(data || {}); // Siempre devuelve algo
//   } catch (error) {
//     console.error("Error cargando overrides desde KV:", error);
//     return NextResponse.json({ error: "Error interno" }, { status: 500 });
//   }
// }

// // 👉 POST - guardar overrides (protegido)
// export async function POST(req) {
//   try {
//     const body = await req.json();

//     if (body.password !== process.env.ADMIN_PASSWORD) {
//       return unauthorized();
//     }

//     await kv.set("combustibles_overrides", body.data);

//     return NextResponse.json({ success: true });
//   } catch (error) {
//     console.error("Error guardando overrides:", error);
//     return NextResponse.json({ error: "Error interno" }, { status: 500 });
//   }
// }
// Falta agregar ADMIN_PASSWORD=tuPasswordSegura  en pagina de VERCEL => Project → Settings → Environment Variables
