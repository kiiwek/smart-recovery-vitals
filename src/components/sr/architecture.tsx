import { ArrowRight } from "lucide-react";

const FLOWS: [string, string, string][] = [
  ["MAX30102", "I2C", "EFR32xG21"],
  ["MAX6675", "SPI", "EFR32xG21"],
  ["EFR32xG21", "UART", "PC app (C)"],
  ["PC app (C)", "HTTPS", "Supabase"],
  ["EFR32xG21", "BLE Advertising", "Smartphone"],
  ["Supabase", "REST", "smart.recovery web"],
];

export function Architecture() {
  return (
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {FLOWS.map(([a, via, b]) => (
        <li key={a + b} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-2xl bg-muted px-3 py-3 text-sm">
          <span className="min-w-0 truncate rounded-xl bg-card px-2.5 py-1.5 text-center font-semibold text-foreground shadow-soft">{a}</span>
          <span className="flex shrink-0 flex-col items-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{via}<ArrowRight className="h-4 w-4 text-primary" /></span>
          <span className="min-w-0 truncate rounded-xl bg-card px-2.5 py-1.5 text-center font-semibold text-foreground shadow-soft">{b}</span>
        </li>
      ))}
    </ul>
  );
}

export const HARDWARE: [string, string][] = [
  ["EFR32MG21A020F1024IM32", "MCU (EFR32xG21)"],
  ["BRD4180B", "Radio board"],
  ["BRD4001A", "Wireless starter kit mainboard"],
  ["MAX30102", "Heart rate & SpO₂ sensor (I2C)"],
  ["MAX6675", "Thermocouple temperature (SPI)"],
  ["Simplicity SDK 2024.6.0", "Firmware SDK"],
];
