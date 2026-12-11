"use client";

import { useT } from "@/lib/i18n";
import { useState, type FormEvent, type ReactNode } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { CATEGORIES, CONDITIONS, type Category, type Condition, type Location } from "../../convex/model";
import { PickerMap, useMyLocation } from "@/components/map";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export type ToolInput = { name: string; category: Category; condition: Condition; description: string; location?: Location };

const blank: ToolInput = { name: "", category: "power_tools", condition: "good", description: "" };

// Add or edit a tool in a dialog. `onSubmit` returns true when saved, which closes the dialog.
export function ToolDialog({
  trigger,
  title,
  description,
  submitLabel,
  initial = blank,
  onSubmit,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  submitLabel: string;
  initial?: ToolInput;
  onSubmit: (input: ToolInput) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(initial);
  const [busy, setBusy] = useState(false);
  const t = useT();
  const set = <K extends keyof ToolInput>(key: K, value: ToolInput[K]) => setInput((prev) => ({ ...prev, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const ok = await onSubmit({ ...input, name: input.name.trim(), description: input.description.trim() });
    setBusy(false);
    if (ok) setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setInput(initial);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-6">
            <Field>
              <FieldLabel htmlFor="tool-name">{t("Name")}</FieldLabel>
              <Input
                id="tool-name"
                required
                minLength={2}
                maxLength={80}
                value={input.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder={t("Cordless drill")}
                autoFocus
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="tool-category">{t("Category")}</FieldLabel>
                <Select value={input.category} onValueChange={(v) => set("category", v as Category)}>
                  <SelectTrigger id="tool-category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORIES).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {t(label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="tool-condition">{t("Condition")}</FieldLabel>
                <Select value={input.condition} onValueChange={(v) => set("condition", v as Condition)}>
                  <SelectTrigger id="tool-condition" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CONDITIONS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {t(label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="tool-description">{t("Short description")}</FieldLabel>
              <Textarea
                id="tool-description"
                rows={3}
                maxLength={500}
                value={input.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder={t("18V, two batteries, charger included.")}
              />
            </Field>
            <LocationField value={input.location} onChange={(location) => set("location", location)} />
          </FieldGroup>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t("Cancel")}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={busy}>
              {busy ? t("Saving...") : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LocationField({ value, onChange }: { value: Location | undefined; onChange: (location: Location) => void }) {
  const { status, locate } = useMyLocation();
  const t = useT();
  return (
    <Field>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel>{t("Pickup spot")}</FieldLabel>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={status === "asking"}
          onClick={() => locate(onChange)}
        >
          <LocateFixed /> {t(status === "asking" ? "Locating..." : "Use my location")}
        </Button>
      </div>
      <div className="h-48 overflow-hidden rounded-lg border">
        <PickerMap value={value} onChange={onChange} />
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="size-3.5" />
        {t(
          status === "denied"
            ? "Location access was blocked. Click the map instead."
            : "Click the map to drop a pin. Neighbours see an area within about 100 m, never your exact address.",
        )}
      </p>
    </Field>
  );
}
