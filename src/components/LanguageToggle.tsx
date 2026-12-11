"use client";

import { Languages } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

// Shows the language you can switch TO, in that language.
export function LanguageToggle() {
  const { locale, setLocale } = useLocale();
  const next = locale === "ar" ? "en" : "ar";
  return (
    <Button variant="ghost" size="sm" onClick={() => setLocale(next)} lang={next} aria-label={next === "ar" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}>
      <Languages /> {next === "ar" ? "العربية" : "English"}
    </Button>
  );
}
