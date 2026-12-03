import Card from "../components/Card";
import {
  getEuro,
  getReal,
  getPesoChileno,
  getPesoUruguayo,
} from "../lib/dolar";
import { formatFechaHora } from "../lib/date";

function BanderaUE() {
  const estrellas = Array.from({ length: 12 }, (_, idx) => {
    const angulo = ((idx * 30 - 90) * Math.PI) / 180;
    const cx = 12 + 4.4 * Math.cos(angulo);
    const cy = 8 + 4.4 * Math.sin(angulo);
    return (
      <circle
        key={idx}
        cx={cx.toFixed(2)}
        cy={cy.toFixed(2)}
        r="0.7"
        fill="#ffcc00"
      />
    );
  });

  return (
    <svg
      viewBox="0 0 24 16"
      className="h-4 w-5 shrink-0 rounded-[3px] shadow-2xs"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#003399" />
      {estrellas}
    </svg>
  );
}

function BanderaBrasil() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="h-4 w-5 shrink-0 rounded-[3px] shadow-2xs"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#009b3a" />
      <polygon points="12,2.2 21.2,8 12,13.8 2.8,8" fill="#ffdf00" />
      <circle cx="12" cy="8" r="3.4" fill="#002776" />
      <path
        d="M8.8,7.4 Q12,6.2 15.2,8.4"
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.85"
      />
    </svg>
  );
}

function BanderaChile() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="h-4 w-5 shrink-0 rounded-[3px] shadow-2xs"
      aria-hidden="true"
    >
      <rect width="24" height="8" y="0" fill="#ffffff" />
      <rect width="24" height="8" y="8" fill="#d52b1e" />
      <rect width="9" height="8" x="0" y="0" fill="#0039a6" />
      <polygon
        points="4.5,1.6 5.2,3.6 7.3,3.6 5.6,4.9 6.2,6.9 4.5,5.6 2.8,6.9 3.4,4.9 1.7,3.6 3.8,3.6"
        fill="#ffffff"
      />
    </svg>
  );
}

function BanderaUruguay() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="h-4 w-5 shrink-0 rounded-[3px] shadow-2xs"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#ffffff" />
      <rect width="24" height="1.77" y="1.77" fill="#0038a8" />
      <rect width="24" height="1.77" y="5.33" fill="#0038a8" />
      <rect width="24" height="1.77" y="8.88" fill="#0038a8" />
      <rect width="24" height="1.77" y="12.44" fill="#0038a8" />
      <rect width="9" height="8.88" x="0" y="0" fill="#ffffff" />
      <circle cx="4.5" cy="4.44" r="2.2" fill="#fcd116" />
      <circle
        cx="4.5"
        cy="4.44"
        r="2.2"
        fill="none"
        stroke="#7b3f00"
        strokeWidth="0.45"
      />
    </svg>
  );
}

function formatPrecio(valor) {
  const num = Number(valor);
  if (valor === null || valor === undefined || !Number.isFinite(num)) {
    return "-";
  }
  return `$${num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default async function MonedasSection() {
  const [euro, real, pChileno, pUruguayo] = await Promise.all([
    getEuro(),
    getReal(),
    getPesoChileno(),
    getPesoUruguayo(),
  ]);

  const monedas = [
    {
      key: "euro",
      nombre: "Euro",
      icono: <BanderaUE />,
      data: euro,
    },
    {
      key: "real",
      nombre: "Real",
      icono: <BanderaBrasil />,
      data: real,
    },
    {
      key: "chileno",
      nombre: "Peso Chileno",
      icono: <BanderaChile />,
      data: pChileno,
    },
    {
      key: "uruguayo",
      nombre: "Peso Uruguayo",
      icono: <BanderaUruguay />,
      data: pUruguayo,
    },
  ];

  return (
    <Card
      noPadding
      className="sm:px-1 sm:py-1 content-center"
      title={
        <span className="font-bold text-base text-gray-800 dark:text-gray-100">
          Cotizaciones
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-3 p-3 min-[520px]:grid-cols-2">
        {monedas.map(({ key, nombre, icono, data }) => {
          const fecha = data?.fechaActualizacion
            ? formatFechaHora(data.fechaActualizacion)?.fecha
            : null;

          return (
            <div
              key={key}
              className="flex flex-col justify-between rounded-xl border border-gray-100 bg-gray-50/50 p-3 dark:border-gray-800 dark:bg-gray-800/20"
            >
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-gray-800 dark:text-gray-100 sm:text-base">
                  {icono}
                  <span className="truncate text-sm">{nombre}</span>
                </h3>
                <div className="space-y-1.5 text-xs sm:text-sm">
                  <p className="flex items-center justify-between gap-2 text-gray-500 dark:text-gray-400">
                    <span className="py-0.5 text-left">Compra:</span>
                    <span className="rounded-md border border-amber-200/60 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-400 sm:text-sm">
                      {formatPrecio(data?.compra)}
                    </span>
                  </p>
                  <p className="flex items-center justify-between gap-2 text-gray-500 dark:text-gray-400">
                    <span className="py-0.5 text-left">Venta:</span>
                    <span className="rounded-md border border-emerald-200/50 bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400 sm:text-sm">
                      {formatPrecio(data?.venta)}
                    </span>
                  </p>
                </div>
              </div>
              <small className="mt-2 block border-t border-gray-200/40 pt-1 text-[10px] text-gray-400 dark:border-gray-700/40 dark:text-gray-500">
                Actualizado: {fecha || "-"}
              </small>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
// import Card from "../components/Card";
// import { getEuro, getReal } from "../lib/dolar";
// import { formatFechaHora } from "../lib/date";

// export default async function MonedasSection() {
//   const [euro, real] = await Promise.all([getEuro(), getReal()]);

//   const fechaEuro = euro?.fechaActualizacion
//     ? formatFechaHora(euro.fechaActualizacion)
//     : null;

//   const fechaReal = real?.fechaActualizacion
//     ? formatFechaHora(real.fechaActualizacion)
//     : null;

//   return (
//     <div className="flex gap-16 border border-gray-200 rounded-lg">
//       <Card title={<span className="font-semibold">Euro</span>} noBorder>
//         <p className="text-sm">Compra: ${euro?.compra?.toFixed(2) ?? "-"}</p>
//         <p className="text-sm">Venta: ${euro?.venta?.toFixed(2) ?? "-"}</p>
//         <small className="text-gray-400 text-xs">
//           Actualizado al: {fechaEuro?.fecha || "-"}
//         </small>
//       </Card>

//       <Card title={<span className="font-semibold">Real</span>} noBorder>
//         <p className="text-sm">Compra: ${real?.compra?.toFixed(2) ?? "-"}</p>
//         <p className="text-sm">Venta: ${real?.venta?.toFixed(2) ?? "-"}</p>
//         <small className="text-gray-400 text-xs">
//           Actualizado al: {fechaReal?.fecha || "-"}
//         </small>
//       </Card>
//     </div>
//   );
// }
