import { Roboto } from "next/font/google";
import "./globals.css";
import Nav from "./components/Nav";
import Providers from "./providers";
import ServiceWorkerRegister from "./ServiceWorkerRegister";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata = {
  title: "Dashboard Económico",
  description: "Indicadores económicos en tiempo real",
  icons: "/favicon.ico",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Dashboard",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9fcf3" },
    { media: "(prefers-color-scheme: dark)", color: "#030712" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${roboto.variable} font-sans antialiased bg-[#f9fcf3] text-gray-900 dark:bg-gray-950 dark:text-gray-100 transition-colors`}
      >
        <ServiceWorkerRegister />
        <Providers>
          <Nav />
          {children}
        </Providers>
      </body>
    </html>
  );
}
