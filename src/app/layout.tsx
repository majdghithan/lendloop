import type { Metadata, Viewport } from "next";
import { Geist, Tajawal } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { Toaster } from "@/components/ui/sonner";
import { LocaleProvider } from "@/lib/i18n";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
// Tajawal: open-licence (SIL OFL) Arabic sans, made for screens. Latin text stays in Geist.
const arabic = Tajawal({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "700", "800"] });

export const metadata: Metadata = {
  title: "LendLoop",
  description: "Borrow what you need. Lend what you don't.",
  icons: { icon: "/favicon.ico", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "LendLoop", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#05603f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${arabic.variable}`}>
      <body className="min-h-screen font-sans">
        <ClerkProvider>
          <LocaleProvider>
            <ConvexClientProvider>{children}</ConvexClientProvider>
            <Toaster position="bottom-right" richColors />
          </LocaleProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
