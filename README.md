# Walletomy

**Surgical removal of impulse spending.**

Offline-first daily safe-to-spend & Indonesian Rupiah cash-rationing PWA and Android app (`com.yusrb.walletomy`). Zero cloud, zero login, zero corporate jargon.

## Ration Engine Formula

Every day recalibrates automatically so underspending rolls forward and overspending absorbs gently across the rest of your payday cycle:

- `netPool = monthlyIncome + extraIncomeInPool - activeFixedBills - lockedSavings`
- `remainingPool = netPool - spentBeforeToday`
- `todayAllowance = Math.max(0, remainingPool / daysRemainingIncludingToday)`
- `todayRemaining = todayAllowance - spentToday`

## Local Storage & Privacy

All cycles, transactions, fixed envelopes, milestone savings jars, and 72-hour impulse quarantine records persist locally inside IndexedDB (`walletomy-db` via `idb`). Use the **Clinic** tab to export UTF-8 BOM `.csv` spreadsheets or full `.json` backups anytime.

## Development

```bash
npm install
npm run dev
npm run build
```

## Android Capacitor Build

```bash
npm run cap:sync
cd android
./gradlew assembleDebug
```
