const BASE_URL = "https://dolarapi.com/v1";
const DOLARES_URL = "https://api.argentinadatos.com/v1/cotizaciones/dolares";

const isDev = process.env.NODE_ENV === "development";

export async function getDolaresHistorico() {
  const res = await fetch(DOLARES_URL, {
    cache: isDev ? "no-store" : undefined,
  });
  if (!res.ok) {
    throw new Error("Error obteniendo dolares");
  }
  return res.json();
}

export async function getDolares() {
  const res = await fetch(`${BASE_URL}/dolares`, {
    cache: isDev ? "no-store" : undefined,
    // next: { revalidate: isDev ? 0 : 60 },
  });

  if (!res.ok) {
    throw new Error("Error obteniendo dólares");
  }

  return res.json();
}

export async function getEuro() {
  const res = await fetch(`${BASE_URL}/cotizaciones/eur`, {
    cache: isDev ? "no-store" : undefined,
    next: { revalidate: isDev ? 0 : 60 },
  });

  if (!res.ok) {
    throw new Error("Error obteniendo euro");
  }

  return res.json();
}

export async function getReal() {
  const res = await fetch(`${BASE_URL}/cotizaciones/brl`, {
    cache: isDev ? "no-store" : undefined,
    next: { revalidate: isDev ? 0 : 60 },
  });

  if (!res.ok) {
    throw new Error("Error obteniendo real");
  }

  return res.json();
}

export async function getPesoChileno() {
  const res = await fetch(`${BASE_URL}/cotizaciones/clp`, {
    cache: isDev ? "no-store" : undefined,
    next: { revalidate: isDev ? 0 : 60 },
  });

  if (!res.ok) {
    throw new Error("Error obteniendo peso chileno");
  }

  return res.json();
}

export async function getPesoUruguayo() {
  const res = await fetch(`${BASE_URL}/cotizaciones/uyu`, {
    cache: isDev ? "no-store" : undefined,
    next: { revalidate: isDev ? 0 : 60 },
  });

  if (!res.ok) {
    throw new Error("Error obteniendo peso uruguayo");
  }

  return res.json();
}
