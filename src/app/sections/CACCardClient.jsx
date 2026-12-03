"use client";

import { useMemo, useState } from "react";
import Card from "../components/Card";
import { formatPeriodoCAC } from "../lib/date";

const MESES = [
  { value: "01", label: "Enero" },
  { value: "02", label: "Febrero" },
  { value: "03", label: "Marzo" },
  { value: "04", label: "Abril" },
  { value: "05", label: "Mayo" },
  { value: "06", label: "Junio" },
  { value: "07", label: "Julio" },
  { value: "08", label: "Agosto" },
  { value: "09", label: "Septiembre" },
  { value: "10", label: "Octubre" },
  { value: "11", label: "Noviembre" },
  { value: "12", label: "Diciembre" },
];

function getYearMonth(period) {
  if (!period) return null;
  const parts = String(period).split("-");
  if (parts.length < 2) return null;

  const year = parts[0];
  const month = parts[1].padStart(2, "0");
  if (!year || !month) return null;

  return { year, month, key: `${year}-${month}` };
}

function calcularVariacion(actual, previo) {
  if (
    actual === null ||
    actual === undefined ||
    previo === null ||
    previo === undefined ||
    previo === 0
  ) {
    return null;
  }
  return ((actual - previo) / previo) * 100;
}

function formatNumber(value) {
  return Number(value).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function VariacionBadge({ variacion }) {
  if (variacion === null) return null;

  const isPositive = variacion > 0;
  const isNegative = variacion < 0;

  const badgeStyles = isPositive
    ? "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
    : isNegative
      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
      : "bg-gray-500/10 text-gray-500 border-gray-500/20";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${badgeStyles}`}
    >
      {isPositive && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-3 w-3"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M12 4l6 8h-4v8h-4v-8H6z" />
        </svg>
      )}
      {isNegative && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-3 w-3"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M12 20l-6-8h4V4h4v8h4z" />
        </svg>
      )}
      {variacion === 0 && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-3 w-3"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <circle cx="12" cy="12" r="5" />
        </svg>
      )}
      {Math.abs(variacion).toFixed(2)}%
    </span>
  );
}

export default function CACCardClient({ historico = [] }) {
  const ultimoIndex = historico.length - 1;
  const [selectedIndex, setSelectedIndex] = useState(
    ultimoIndex >= 0 ? ultimoIndex : -1,
  );

  const indexByYearMonth = useMemo(() => {
    const map = new Map();
    historico.forEach((item, idx) => {
      const ym = getYearMonth(item?.period);
      if (ym) map.set(ym.key, idx);
    });
    return map;
  }, [historico]);

  const years = useMemo(() => {
    const set = new Set();
    historico.forEach((item) => {
      const ym = getYearMonth(item?.period);
      if (ym) set.add(ym.year);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [historico]);

  if (ultimoIndex < 0 || !historico[ultimoIndex]) {
    return <Card title="CAC">No disponible</Card>;
  }

  const currentIdx =
    selectedIndex >= 0 && selectedIndex < historico.length
      ? selectedIndex
      : ultimoIndex;

  const actual = historico[currentIdx];
  const anterior = currentIdx > 0 ? historico[currentIdx - 1] : null;
  const ymActual = getYearMonth(actual?.period);

  const handleSelectPeriod = (nextMonth, nextYear) => {
    const exactIdx = indexByYearMonth.get(`${nextYear}-${nextMonth}`);
    if (exactIdx !== undefined) {
      setSelectedIndex(exactIdx);
      return;
    }

    const candidates = historico
      .map((item, idx) => ({ ym: getYearMonth(item?.period), idx }))
      .filter((entry) => entry.ym?.year === nextYear);

    if (candidates.length > 0) {
      candidates.sort(
        (a, b) =>
          Math.abs(Number(a.ym.month) - Number(nextMonth)) -
          Math.abs(Number(b.ym.month) - Number(nextMonth)),
      );
      setSelectedIndex(candidates[0].idx);
    }
  };

  const variacionGeneral =
    actual?.general != null && anterior?.general != null
      ? calcularVariacion(actual.general, anterior.general)
      : null;

  const variacionMateriales =
    actual?.materials != null && anterior?.materials != null
      ? calcularVariacion(actual.materials, anterior.materials)
      : null;

  const variacionManoObra =
    actual?.labour_force != null && anterior?.labour_force != null
      ? calcularVariacion(actual.labour_force, anterior.labour_force)
      : null;

  const isLatest = currentIdx === ultimoIndex;

  return (
    <div id="cac" className="flex flex-col">
      <Card title="Índice CAC">
        {/* Selector compacto de Mes y Año */}
        {ymActual && years.length > 0 && (
          <>
          <p className="text-xs text-center mb-2">Elija mes y año para ver el indice correspondiente</p>
          <div className="mb-3 flex items-center justify-center gap-2 rounded-lg border border-gray-200/70 bg-gray-50/80 px-2.5 py-1.5 dark:border-neutral-800 dark:bg-neutral-900/60">

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Mes CAC"
                value={ymActual.month}
                onChange={(e) =>
                  handleSelectPeriod(e.target.value, ymActual.year)
                }
                className="cursor-pointer rounded-lg border border-gray-200/80 bg-white px-2 py-1 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-neutral-700/80 dark:bg-neutral-800/90 dark:text-gray-200 dark:hover:border-neutral-600"
              >
                {MESES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Año CAC"
                value={ymActual.year}
                onChange={(e) =>
                  handleSelectPeriod(ymActual.month, e.target.value)
                }
                className="cursor-pointer rounded-lg border border-gray-200/80 bg-white px-2 py-1 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-neutral-700/80 dark:bg-neutral-800/90 dark:text-gray-200 dark:hover:border-neutral-600"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            {!isLatest && (
              <button
                type="button"
                onClick={() => setSelectedIndex(ultimoIndex)}
                className="cursor-pointer rounded-lg border border-blue-500/20 bg-blue-500/10 px-2 py-1 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-500/15 dark:text-blue-400 dark:hover:bg-blue-500/20"
              >
                Último
              </button>
            )}
          </div>
          </>
        )}

        <div className="flex flex-col items-center justify-center border-b border-gray-100 pb-3 pt-0.5 dark:border-neutral-800">
          <span className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Índice General
          </span>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <p className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400 sm:text-3xl">
              {actual.general != null
                ? formatNumber(actual.general)
                : "No disponible"}
            </p>

            <VariacionBadge variacion={variacionGeneral} />
          </div>
        </div>

        <div className="space-y-2 pt-3">
          <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-gray-50 dark:hover:bg-neutral-800/50">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300 sm:text-sm">
              Materiales
            </span>

            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-gray-900 dark:text-white sm:text-base">
                {actual.materials != null
                  ? formatNumber(actual.materials)
                  : "No disponible"}
              </span>

              <VariacionBadge variacion={variacionMateriales} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-gray-50 dark:hover:bg-neutral-800/50">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300 sm:text-sm">
              Mano de obra
            </span>

            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-gray-900 dark:text-white sm:text-base">
                {actual.labour_force != null
                  ? formatNumber(actual.labour_force)
                  : "No disponible"}
              </span>

              <VariacionBadge variacion={variacionManoObra} />
            </div>
          </div>

          <div className="pt-1.5 text-center">
            <span className="inline-block rounded-full border border-gray-200/50 bg-gray-100 px-3 py-1 text-[11px] font-medium text-gray-500 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-gray-400">
              Período: {formatPeriodoCAC(actual.period)}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}