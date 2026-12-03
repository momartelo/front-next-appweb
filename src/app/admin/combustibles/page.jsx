"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Editor from "@monaco-editor/react";

const BANDERAS_KEYS = ["ypf", "shell", "axion", "puma"];
const PRODUCTOS_KEYS = ["super", "premium", "gasoil", "gasoilPremium"];

function getUltimoRegistro(store) {
  const hist = Array.isArray(store?.historico) ? store.historico : [];
  return hist.at(-1) ?? null;
}

function getDiffHistorico(originalStore, editedStore) {
  const origLast = getUltimoRegistro(originalStore);
  const editLast = getUltimoRegistro(editedStore);

  if (!origLast?.banderas || !editLast?.banderas) return {};

  const diff = {};

  BANDERAS_KEYS.forEach((empresa) => {
    const origEmp = origLast.banderas[empresa] || {};
    const editEmp = editLast.banderas[empresa] || {};
    const cambios = [];

    PRODUCTOS_KEYS.forEach((prod) => {
      const prevVal = origEmp[prod];
      const nextVal = editEmp[prod];

      if (Number(prevVal) !== Number(nextVal)) {
        cambios.push({
          producto: prod,
          from: prevVal,
          to: nextVal,
        });
      }
    });

    if (origLast.fecha !== editLast.fecha || cambios.length > 0) {
      diff[empresa] = {
        fechaFrom: origLast.fecha,
        fechaTo: editLast.fecha,
        cambios,
      };
    }
  });

  return diff;
}

function validateHistoricoStructure(data) {
  if (!data || typeof data !== "object") return false;
  if (!Array.isArray(data.historico) || data.historico.length === 0) {
    return false;
  }

  return data.historico.every((item) => {
    if (!item || typeof item !== "object") return false;
    if (typeof item.fecha !== "string" || !item.fecha.trim()) return false;
    if (!item.banderas || typeof item.banderas !== "object") return false;

    return Object.values(item.banderas).every(
      (b) => b && typeof b === "object",
    );
  });
}

export default function AdminPage() {
  const [json, setJson] = useState("");
  const [debouncedJson, setDebouncedJson] = useState("");
  const [status, setStatus] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [modalStatus, setModalStatus] = useState("");
  const [originalData, setOriginalData] = useState({});
  const [isDark, setIsDark] = useState(false);

  const showStatus = useCallback((msg) => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 6000);
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch("/api/admin/combustibles", {
          cache: "no-store",
        });
        if (!res.ok) throw new Error();
        const data = await res.json();

        setOriginalData(data);
        const formatted = JSON.stringify(data, null, 2);
        setJson(formatted);
        setDebouncedJson(formatted);

        showStatus("✅ Historial sincronizado");
      } catch {
        showStatus("❌ Error al conectar con la API");
      }
    }

    loadData();
  }, [showStatus]);

  useEffect(() => {
    const checkTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    checkTheme();

    const observer = new MutationObserver(() => checkTheme());
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedJson(json), 300);
    return () => clearTimeout(timeout);
  }, [json]);

  const parsedJson = useMemo(() => {
    try {
      return JSON.parse(debouncedJson);
    } catch {
      return null;
    }
  }, [debouncedJson]);

  const isStructurallyValid = useMemo(() => {
    if (!parsedJson) return false;
    return validateHistoricoStructure(parsedJson);
  }, [parsedJson]);

  const diff = useMemo(() => {
    if (!parsedJson) return {};
    return getDiffHistorico(originalData, parsedJson);
  }, [parsedJson, originalData]);

  const totalChanges = useMemo(() => {
    let count = 0;
    Object.values(diff).forEach((empresa) => {
      count += empresa.cambios.length;
      if (empresa.fechaFrom !== empresa.fechaTo) count += 1;
    });
    return count;
  }, [diff]);

  const handleFormat = () => {
    if (parsedJson) {
      setJson(JSON.stringify(parsedJson, null, 2));
    }
  };

  // Atajo práctico: agrega una nueva entrada mensual copiando el último registro
  const handleAddMonthEntry = () => {
    const base = parsedJson || originalData;
    const hist = Array.isArray(base?.historico) ? [...base.historico] : [];
    const ultimo = hist.at(-1);
    const hoy = new Date().toISOString().slice(0, 10);

    const nuevaEntrada = {
      fecha: hoy,
      banderas: ultimo?.banderas
        ? structuredClone(ultimo.banderas)
        : {
            ypf: { super: 0, premium: 0, gasoil: 0, gasoilPremium: 0 },
            shell: { super: 0, premium: 0, gasoil: 0, gasoilPremium: 0 },
            axion: { super: 0, premium: 0, gasoil: 0, gasoilPremium: 0 },
            puma: { super: 0, premium: 0, gasoil: 0, gasoilPremium: 0 },
          },
    };

    const nextStore = {
      ciudad: base?.ciudad || "Mar del Plata",
      historico: [...hist, nuevaEntrada],
    };

    const formatted = JSON.stringify(nextStore, null, 2);
    setJson(formatted);
    setDebouncedJson(formatted);
    showStatus(`➕ Nueva entrada (${hoy}) agregada al final del historial`);
  };

  const handleSave = useCallback(() => {
    if (!parsedJson) return alert("El JSON tiene errores de sintaxis.");
    if (!isStructurallyValid)
      return alert("La estructura del JSON es incorrecta.");
    setModalOpen(true);
    setModalStatus("");
  }, [parsedJson, isStructurallyValid]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  async function confirmSave() {
    if (!passwordInput) return setModalStatus("Escribe la contraseña");

    setModalStatus("Enviando...");

    const ultimoEditado = getUltimoRegistro(parsedJson);

    try {
      const res = await fetch("/api/admin/combustibles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: passwordInput,
          fecha: ultimoEditado?.fecha,
          banderas: ultimoEditado?.banderas,
          data: parsedJson,
        }),
      });

      if (res.ok) {
        setModalStatus("✅ ¡Guardado!");
        const formatted = JSON.stringify(parsedJson, null, 2);
        setOriginalData(parsedJson);
        setJson(formatted);
        setDebouncedJson(formatted);

        showStatus("✅ Historial actualizado con éxito");

        setTimeout(() => {
          setModalOpen(false);
          setPasswordInput("");
        }, 1000);
      } else {
        setModalStatus("❌ Password incorrecta");
      }
    } catch {
      setModalStatus("❌ Error de red");
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-70px)] max-w-7xl flex-col space-y-6 p-4 md:p-8">
      <header className="flex flex-col items-center justify-between gap-4 border-b border-gray-200 pb-6 dark:border-gray-700 md:flex-row">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            Panel de Combustibles · Historial
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Edita o suma cargas mensuales sin perder el historial
            {status ? ` · ${status}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAddMonthEntry}
            className="cursor-pointer rounded border border-emerald-600 px-3.5 py-2 text-sm font-medium text-emerald-600 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300"
          >
            + Nueva fecha
          </button>

          <button
            type="button"
            onClick={handleFormat}
            className="cursor-pointer rounded border border-indigo-600 px-4 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-600 hover:text-white dark:text-white"
          >
            {"{ }"} Formatear
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!parsedJson || !isStructurallyValid}
            className={`rounded px-6 py-2 text-sm font-medium transition dark:text-white ${
              parsedJson && isStructurallyValid
                ? "cursor-pointer border border-indigo-600 text-indigo-600 hover:bg-indigo-600 hover:text-white"
                : "cursor-not-allowed border border-gray-300 bg-transparent text-gray-400"
            }`}
          >
            Guardar
          </button>
        </div>
      </header>

      {totalChanges > 0 && (
        <div className="rounded border border-yellow-200 bg-yellow-50 px-3 py-2 text-center text-xs text-yellow-700 shadow dark:border-yellow-700 dark:bg-yellow-900 dark:text-yellow-200">
          Hay {totalChanges} modificaciones sin guardar
        </div>
      )}

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex min-h-95 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-500 dark:bg-gray-800 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 dark:border-gray-700">
            <span className="font-mono text-xs uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Editor JSON (historico)
            </span>
            {!parsedJson ? (
              <span className="animate-pulse text-xs font-bold text-red-500">
                JSON INVÁLIDO
              </span>
            ) : !isStructurallyValid ? (
              <span className="text-xs font-bold text-orange-500">
                ESTRUCTURA INCORRECTA
              </span>
            ) : null}
          </div>
          <div className="min-h-0 flex-1">
            <Editor
              height="100%"
              defaultLanguage="json"
              value={json}
              onChange={(value) => setJson(value ?? "")}
              theme={isDark ? "vs-dark" : "vs"}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                automaticLayout: true,
                formatOnPaste: true,
                formatOnType: true,
              }}
            />
          </div>
        </div>

        <aside className="flex min-h-0 flex-col rounded-lg border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-500 dark:bg-gray-800">
          <h2 className="mb-4 border-b pb-2 text-sm font-bold text-gray-700 dark:border-gray-600 dark:text-gray-200">
            CAMBIOS DETECTADOS ({totalChanges})
          </h2>

          <div className="flex-1 overflow-y-auto pr-2">
            {Object.keys(diff).length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-sm italic text-gray-400 dark:text-gray-500">
                No se detectan diferencias en el último registro
              </div>
            ) : (
              Object.entries(diff).map(([empresa, info]) => {
                const deltaFecha = info.fechaFrom !== info.fechaTo;

                return (
                  <div
                    key={empresa}
                    className="mb-3 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900"
                  >
                    <p className="mb-1 text-xs font-bold uppercase text-indigo-900 dark:text-indigo-300">
                      {empresa}
                    </p>

                    {deltaFecha && (
                      <div className="mb-2 flex items-center gap-2 rounded bg-blue-50 px-2 py-1 text-xs dark:bg-blue-900/30">
                        <span className="w-12 text-gray-400">fecha</span>
                        <span className="text-red-500 line-through">
                          {info.fechaFrom}
                        </span>
                        <span className="text-gray-400">→</span>
                        <span className="font-bold text-green-600">
                          {info.fechaTo}
                        </span>
                      </div>
                    )}

                    <div className="space-y-1">
                      {info.cambios.map((c) => {
                        const delta = Number(c.to) - Number(c.from);
                        return (
                          <div
                            key={c.producto}
                            className="flex items-center justify-between gap-2 rounded bg-green-50 px-2 py-1 text-xs dark:bg-green-900/30"
                          >
                            <span className="font-medium text-gray-700 dark:text-gray-200">
                              {c.producto}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-red-500 line-through">
                                {c.from}
                              </span>
                              <span className="text-gray-400">→</span>
                              <span className="font-bold text-green-600">
                                {c.to}
                              </span>
                              <span className="text-[10px] font-bold text-green-600">
                                ({delta > 0 ? `+${delta}` : delta})
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-sm overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-gray-900"
            onKeyDown={(e) => e.key === "Enter" && confirmSave()}
          >
            <div className="space-y-4 p-6">
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                  Confirmar Cambios
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Se guardarán {totalChanges} cambios en el historial
                </p>
              </div>

              <input
                type="password"
                placeholder="Contraseña de administrador"
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 text-gray-800 outline-none transition focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoFocus
              />

              {modalStatus && (
                <div
                  className={`rounded p-2 text-center text-xs font-bold ${
                    modalStatus.includes("❌")
                      ? "bg-red-50 text-red-600 dark:bg-red-900"
                      : "bg-indigo-50 text-indigo-600 dark:bg-indigo-900"
                  }`}
                >
                  {modalStatus}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  className="flex-1 rounded-lg px-4 py-2 font-semibold text-gray-500 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                  onClick={() => {
                    setModalOpen(false);
                    setPasswordInput("");
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-md transition hover:bg-indigo-700"
                  onClick={confirmSave}
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
