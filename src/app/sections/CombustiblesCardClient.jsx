"use client";

import { useState } from "react";
import Card from "../components/Card";
import { obtenerEstadoBanderas } from "../lib/combustibles";

const BANDERAS_META = [
  { key: "ypf", nombre: "YPF", logo: "/logos/ypf.png" },
  { key: "shell", nombre: "Shell", logo: "/logos/shell.png" },
  { key: "axion", nombre: "Axion", logo: "/logos/axion.png" },
  { key: "puma", nombre: "Puma", logo: "/logos/puma.png" },
];

// Formatea "2026-12-03" a "3/12/2026" sin problemas de zona horaria
function formatFechaString(fechaStr) {
  if (!fechaStr) return null;
  const parts = String(fechaStr).split("T")[0].split("-");
  if (parts.length !== 3) return null;
  const [year, month, day] = parts;
  return `${parseInt(day, 10)}/${parseInt(month, 10)}/${year}`;
}

function formatPrecioARS(valor) {
  const num = Number(valor);
  if (valor === null || valor === undefined || !Number.isFinite(num)) {
    return "-";
  }
  return `$${num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function calcularVariacion(actual, previo) {
  const act = Number(actual);
  const prev = Number(previo);
  if (!Number.isFinite(act) || !Number.isFinite(prev) || prev <= 0) {
    return null;
  }
  return ((act - prev) / prev) * 100;
}

export default function CombustiblesCardClient({
  ciudad = "Mar del Plata",
  historico = [],
  ultimo,
  anterior,
}) {
  const [brokenLogos, setBrokenLogos] = useState({});

  // Si llega `historico`, calcula el estado independiente por bandera;
  // si solo llegan `ultimo` y `anterior`, arma un historico mínimo compatible.
  const historicoEfectivo =
    Array.isArray(historico) && historico.length > 0
      ? historico
      : [anterior, ultimo].filter(Boolean);

  const { actualPorBandera, anteriorPorBandera, ultimaFechaGeneral } =
    obtenerEstadoBanderas(historicoEfectivo);

  const tieneAlgunaBandera = BANDERAS_META.some((meta) =>
    Boolean(actualPorBandera[meta.key]),
  );

  if (!tieneAlgunaBandera) {
    return (
      <Card
        title={
          <span className="text-base font-bold text-gray-800 dark:text-gray-100">
            ⛽ Combustibles · {ciudad}
          </span>
        }
      >
        <div className="py-8 text-center text-sm italic text-gray-400 dark:text-gray-500">
          Precios temporalmente no disponibles
        </div>
      </Card>
    );
  }

  const handleLogoError = (key) => {
    setBrokenLogos((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div id="combustibles" className="flex flex-col min-[800px]:flex-1 ">
      <Card
        className="flex flex-1 flex-col sm:px-2"
        title={
          <div className=" flex items-center justify-between gap-2 border-b border-gray-100 pb-2 dark:border-gray-800">
            <span className="text-base font-bold text-gray-800 dark:text-gray-100">
              ⛽ Combustibles · MdP
            </span>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-normal text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              Carga mensual
            </span>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-2.5 pt-2 min-[520px]:grid-cols-2">
          {BANDERAS_META.map((meta) => {
            const actualBandera = actualPorBandera[meta.key];
            if (!actualBandera) return null;

            const anteriorBandera = anteriorPorBandera[meta.key] ?? {};
            const fechaBanderaStr = actualBandera.fecha || ultimaFechaGeneral;
            const fechaFormateada = formatFechaString(fechaBanderaStr);

            const filas = [
              {
                label: "Súper:",
                valor: actualBandera.super,
                prev: anteriorBandera.super,
              },
              {
                label: "Premium:",
                valor: actualBandera.premium,
                prev: anteriorBandera.premium,
              },
              {
                label: "Gasoil:",
                valor: actualBandera.gasoil,
                prev: anteriorBandera.gasoil,
              },
              {
                label: "G. Premium:",
                valor: actualBandera.gasoilPremium,
                prev: anteriorBandera.gasoilPremium,
              },
            ];

            return (
              <div
                key={meta.key}
                className="flex flex-col justify-between rounded-xl border border-gray-100 bg-gray-50/50 p-2 dark:border-gray-800 dark:bg-gray-800/20"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!brokenLogos[meta.key] && (
                        <img
                          src={meta.logo}
                          alt={meta.nombre}
                          onError={() => handleLogoError(meta.key)}
                          className="h-4 w-auto object-contain"
                        />
                      )}
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
                        {meta.nombre}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    {filas.map((fila) => {
                      const variacion = calcularVariacion(
                        fila.valor,
                        fila.prev,
                      );

                      return (
                        <div
                          key={fila.label}
                          className="border-b border-gray-100/80 pb-1.5 last:border-b-0 last:pb-0 dark:border-gray-800/70"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-gray-600 dark:text-gray-300">
                              {fila.label}
                            </span>

                            <div className="flex items-center gap-1.5">
                              {variacion !== null && variacion !== 0 && (
                                <span
                                  className={`text-[10px] font-semibold ${
                                    variacion > 0
                                      ? "text-red-600 dark:text-red-400"
                                      : "text-emerald-600 dark:text-emerald-400"
                                  }`}
                                >
                                  {variacion > 0
                                    ? `+${variacion.toFixed(1)}%`
                                    : `${variacion.toFixed(1)}%`}
                                </span>
                              )}

                              <span className="font-semibold text-gray-900 dark:text-gray-100">
                                {formatPrecioARS(fila.valor)}
                              </span>
                            </div>
                          </div>

                          {fechaFormateada && (
                            <div className="mt-1 text-[9px] leading-tight text-gray-400 dark:text-gray-500">
                              Actualizado: {fechaFormateada}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
