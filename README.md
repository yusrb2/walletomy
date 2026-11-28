# Walletomy v2.0.0

**Surgical removal of impulse spending.**

Offline-first daily safe-to-spend & Indonesian Rupiah cash-rationing PWA and Android app (`com.yusrb.walletomy`). Zero cloud, zero login, zero corporate jargon — styled in a Risograph & Soft Bauhaus Pastel aesthetic with full **Indonesian (`ID`) & English (`EN`)** support.

## Core & v2.0.0 Features

### Ration Tab (Cash Register & Survival Mode)
- **Self-Healing Daily Ration Ring:** Automatically recalibrates today's safe-to-spend cap whenever you save or overspend.
- **Emergency Survival Mode (*Tanggal Tua Lockdown*):** Auto-triggers when funds get tight (`<= 7` days left & `< Rp 30.000/day`, or `< 40%` of baseline ration), or toggle manually. Locks impulse categories and converts remaining cash into **Meals Left**.
- **Smart QRIS / E-Wallet Paste Parser:** 1-tap offline regex extraction for GoPay, DANA, OVO, ShopeePay, BCA, BRI, Mandiri, SeaBank, and QRIS slips (`src/lib/smartParser.ts`).
- **Smart `000 (k)` Key & Split-Bill (`÷2..÷N`) Toggle:** Rapid thousands input plus patungan divider so only your share is deducted.

### Receipt Tab (Visual Insights & Latte Factor)
- **30-Day Pastel Spend Heatmap:** Tap any cycle date to filter receipts by discipline status (Matcha under, Sunbeam tight, Terracotta over).
- **Latte Factor Leak Detector:** Totals micro-expenses (`<= Rp 25.000`) and translates leaks into % of your top sinking fund or daily meal equivalents.
- **7-Day Cap vs Reality & Category Mix Charts:** Interactive pastel SVG charts and perforated daily receipt slips with inline edit & undo.

### Vaults Tab (Behavioral Guardrails)
- **Fixed Envelopes & Milestone Jars:** Lock rent, tuition, and sinking funds out of your daily spendable pool; track 25/50/75/100% jar milestones with live ETA.
- **72-Hour Cooling Ward & Opportunity-Cost Lens:** Inspect work-hours cost, daily ration drop, **Days of Food Equivalent**, and **% of Largest Locked Envelope** before buying.
- **Impulse Graveyard (*Kuburan Barang Batal Beli*):** Buries discarded urges into persistent `graveyard` storage with 1-tap conversion into any Savings Jar.
- **Recurring Burn Rules:** Scheduled daily / Mon–Fri / Mon–Sat / weekly deductions auto-applied once per due date on app open.

### Clinic Tab (Autopsy, QR Sync & Ownership)
- **End-of-Cycle Autopsy Card (.PNG):** Renders a `1080x1350` Risograph summary card via HTML5 Canvas for browser download or native Android share.
- **Offline QR Sync (`WLT2:`):** Compresses paycheck config, envelopes, jars, and recurring rules with `lz-string` into a scannable QR code for zero-cloud cross-device setup transfer.
- **UTF-8 BOM `.csv` & Schema v2 `.json` Backups:** 100% local IndexedDB (`walletomy-db` v2) with backward compatibility for v1.x backups.
- **6-Step Interactive Walkthrough:** Bilingual spotlight tour replayable anytime from the header `?` button or Clinic settings.

## Architecture

- `src/store/walletomyStore.ts` — Centralized `@preact/signals` state, derived computeds, and IndexedDB mutations
- `src/lib/rationEngine.ts` — Self-healing daily math, Survival Mode check, and opportunity-cost simulator
- `src/lib/smartParser.ts` — Offline Indonesian QRIS / e-wallet / mobile-banking text parser
- `src/lib/analyticsEngine.ts` — Spend heatmap, Latte Factor detector, Cycle Autopsy stats & PNG renderer
- `src/lib/qrSync.ts` — `lz-string` + `qrcode` offline device-to-device sync encoder/decoder
- `src/lib/db.ts` — IndexedDB (`idb`) schema v2 with automatic v1 -> v2 upgrade
- `src/components/ui/` — Reusable `ModalSheet` and `StatPill` primitives

## Development

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

## Android Capacitor Release Build

```bash
npm run cap:sync
cd android
chmod +x gradlew
./gradlew assembleRelease
```
