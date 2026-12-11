"use client";

import { useT } from "@/lib/i18n";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Bell, Download, MapPin, Share, SquarePlus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Chrome and Edge fire this; Safari doesn't, so iOS gets written steps instead.
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const SEEN_KEY = "lendloop:install-offer-seen";

const perks = [
  { icon: Zap, text: "Opens straight to your tools, no browser bar" },
  { icon: Bell, text: "Keep an eye on requests with one tap" },
  { icon: MapPin, text: "Find tools around you on the go" },
];

// Registers the service worker, and offers installing the app once (after a short delay).
// `open`/`onOpenChange` let the header button reopen it at any time.
export function InstallApp({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const t = useT();

  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    // Reading browser-only APIs after mount; these never change while the page is open.
    /* eslint-disable react-hooks/set-state-in-effect */
    setInstalled(standalone);
    setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    /* eslint-enable react-hooks/set-state-in-effect */

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    let timer: number | undefined;
    if (!standalone && !localStorage.getItem(SEEN_KEY)) {
      timer = window.setTimeout(() => {
        localStorage.setItem(SEEN_KEY, "1");
        onOpenChange(true);
      }, 2500);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.clearTimeout(timer);
    };
  }, [onOpenChange]);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "accepted") onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-md">
        <div className="flex items-center gap-4 bg-gradient-to-br from-emerald-600 to-emerald-900 px-6 py-6 text-white">
          <Image src="/icons/icon-192.png" alt="" width={64} height={64} className="rounded-2xl shadow-lg ring-1 ring-white/20" />
          <div>
            <p className="text-lg font-semibold">LendLoop</p>
            <p className="text-sm text-white/80">{t("Borrow and lend with neighbours")}</p>
          </div>
        </div>
        <div className="px-6">
          <DialogHeader className="text-start">
            <DialogTitle>{t(installed ? "LendLoop is installed" : "Install the LendLoop app")}</DialogTitle>
            <DialogDescription>
              {t(installed ? "You're using the installed app. Nice." : "Add LendLoop to your home screen. It's free and takes a few seconds.")}
            </DialogDescription>
          </DialogHeader>
          <ul className="mt-4 space-y-3">
            {perks.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Icon className="size-4" />
                </span>
                {t(text)}
              </li>
            ))}
          </ul>
          {!installed && !prompt && (
            <div className="mt-5 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
              {isIos ? (
                <p className="flex flex-wrap items-center gap-1">
                  {t("In Safari, tap")} <Share className="inline size-4" /> <b className="text-foreground">{t("Share")}</b>{t(", then")}{" "}
                  <SquarePlus className="inline size-4" /> <b className="text-foreground">{t("Add to Home Screen")}</b>.
                </p>
              ) : (
                <p>
                  {t("Use the install icon in your browser's address bar, or")} <b className="text-foreground">{t("Install LendLoop")}</b>{" "}
                  {t("in the browser menu. (Over plain http, some browsers only offer this on localhost.)")}
                </p>
              )}
            </div>
          )}
        </div>
        <DialogFooter className="border-t bg-muted/30 px-6 py-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t(installed ? "Close" : "Not now")}
          </Button>
          {!installed && prompt && (
            <Button onClick={install}>
              <Download /> {t("Install app")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
