import { signal } from '@preact/signals';
import type { RationHealthStatus } from './rationEngine';
import type { CategoryId, RecurringFrequency } from '../types/walletomy';

export type Lang = 'id' | 'en';

const LANG_STORAGE_KEY = 'walletomy-lang';

function detectInitialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'id' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }

  try {
    const navLang = (window.navigator.language || '').toLowerCase();
    if (navLang.startsWith('id')) return 'id';
  } catch {
    // Ignore navigator errors
  }

  return 'id';
}

export const lang = signal<Lang>(detectInitialLang());

if (typeof document !== 'undefined') {
  document.documentElement.lang = lang.value;
}

export function setLang(next: Lang): void {
  if (lang.value !== next) {
    lang.value = next;
  }
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // Ignore storage write errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }
}

export function toggleLang(): Lang {
  const next: Lang = lang.value === 'id' ? 'en' : 'id';
  setLang(next);
  return next;
}

export interface TourStepCopy {
  title: string;
  body: string;
}

export interface Translations {
  header: {
    tagline: string;
    replayTourAria: string;
    showNumbersAria: string;
    hideNumbersAria: string;
    maskedLabel: string;
    visibleLabel: string;
  };
  loading: {
    badge: string;
    subtitle: string;
  };
  tabs: {
    ration: string;
    receipt: string;
    vaults: string;
    clinic: string;
    coolingBadgeAria: (count: number) => string;
  };
  undo: {
    removed: (note: string) => string;
    button: string;
  };
  notices: {
    demoLoaded: string;
    demoCleared: string;
    backupRestored: string;
    ledgerWiped: string;
    cycleArchived: string;
    admittedQuarantine: (name: string) => string;
    loggedDirect: (name: string) => string;
    survivedUrge: (name: string) => string;
    exportedFile: (filename: string) => string;
    sharedFile: (filename: string) => string;
    quickLogged: (note: string, amount: string) => string;
    recurringApplied: (count: number) => string;
    convertedToJar: (amount: string, jarName: string) => string;
    qrImported: string;
    pasteParsed: (provider: string) => string;
    pasteFailed: string;
  };
  defaults: {
    incomeNote: string;
    expenseNote: string;
    quickPresets: Array<{ note: string; amount: number; category: CategoryId }>;
  };
  diagnosis: Record<RationHealthStatus, string>;
  ration: {
    statusLabels: Record<RationHealthStatus, string>;
    safeTodayLabel: string;
    daysToPayday: (days: number) => string;
    ringRemainingLabel: string;
    ringOverLabel: string;
    todayCap: string;
    spentToday: string;
    tomorrowEst: string;
    sweepToJar: string;
    chooseJar: string;
    cancel: string;
    sweptStamp: (jarName: string) => string;
    starterPrompt: string;
    loadDemo: string;
    setupPaycheck: string;
    survivalBadge: string;
    survivalToggleOn: string;
    survivalToggleAuto: string;
    survivalToggleOff: string;
    mealsLeftLabel: (count: number) => string;
    survivalMicrocopy: string;
  };
  numpad: {
    quickRepeatLabel: string;
    expenseMode: string;
    incomeMode: string;
    tapToDeduct: string;
    addToPool: string;
    afterLabel: string;
    idrNoCents: string;
    noteExpensePlaceholder: string;
    noteIncomePlaceholder: string;
    autoTagPrefix: string;
    incomeHint: string;
    printCta: string;
    printedPrefix: string;
    printedOk: string;
    clearAria: string;
    backspaceAria: string;
    pasteQrisBtn: string;
    pasteModalBadge: string;
    pasteModalTitle: string;
    pasteModalHint: string;
    pasteTextareaPlaceholder: string;
    pasteParseBtn: string;
    splitLabel: string;
    splitOff: string;
    splitSharePreview: (n: number, share: string) => string;
    survivalLockNote: string;
  };
  categories: Record<CategoryId, { label: string; shortLabel: string }>;
  heatmap: {
    badge: string;
    title: string;
    under: string;
    tight: string;
    over: string;
    empty: string;
    weekdays: [string, string, string, string, string, string, string];
    selectedDaySummary: (date: string, spent: string, cap: string) => string;
    clearDayFilter: string;
  };
  latte: {
    badge: string;
    title: string;
    emptyText: string;
    totalLabel: string;
    countLabel: string;
    shareLabel: string;
    topLeakLabel: string;
    equivalentEnvelope: (pct: number, targetName: string) => string;
    equivalentMeals: (meals: number) => string;
  };
  charts: {
    sevenDayBadge: string;
    sevenDayTitle: string;
    legendCap: string;
    legendUnder: string;
    legendOver: string;
    maxLabel: (val: string) => string;
    beforeCycle: string;
    capShort: string;
    spentShort: string;
    categoryMixBadge: string;
    categoryMixTitle: string;
    noExpensesYet: string;
  };
  receipt: {
    searchPlaceholder: string;
    filterAll: (count: number) => string;
    filterIncome: string;
    filterSweep: string;
    dateFilterPill: (date: string) => string;
    blankBadge: string;
    emptyCycle: string;
    emptySearch: string;
    capPrefix: string;
    outPrefix: string;
    underRation: string;
    overRation: string;
    badgeIncome: string;
    badgeSweep: string;
    deleteBtn: string;
    cancelBtn: string;
    saveBtn: string;
    editAmountAria: string;
    editNoteAria: string;
    itemCount: (count: number) => string;
    dayExpenseLabel: string;
  };
  vaults: {
    jumpEnvelopes: string;
    jumpJars: string;
    jumpQuarantine: string;
    jumpRecurring: string;
  };
  envelopes: {
    badge: string;
    title: string;
    monthlyIncomeLabel: string;
    paydayLabel: string;
    lockedTotalLabel: string;
    netPoolLabel: string;
    listTitle: string;
    addBtn: string;
    closeBtn: string;
    namePlaceholder: string;
    amountPlaceholder: string;
    kindBill: string;
    kindSinking: string;
    saveBtn: string;
    cancelBtn: string;
    emptyText: string;
    perCycle: string;
    on: string;
    off: string;
  };
  jars: {
    badge: string;
    title: string;
    newJarBtn: string;
    closeBtn: string;
    goalPlaceholder: string;
    targetPlaceholder: string;
    initialPlaceholder: string;
    createBtn: string;
    emptyText: string;
    goalDone: string;
    etaText: (days: number, avgStr: string) => string;
    etaPaused: string;
    depositBtn: string;
    depositAmountPlaceholder: string;
    addDepositBtn: string;
  };
  quarantine: {
    badge: string;
    title: string;
    subtitle: string;
    urgesSurvived: string;
    itemPlaceholder: string;
    pricePlaceholder: string;
    verdictApproved: string;
    verdictQuarantine: string;
    reasonZero: string;
    reasonApproved: string;
    reasonQuarantine: string;
    dailyDropLabel: (daysLeft: number) => string;
    perDay: string;
    workHoursLabel: string;
    workHoursUnit: string;
    basedOnHours: (hours: number) => string;
    daysOfFoodLabel: string;
    daysOfFoodVal: (days: number) => string;
    envelopePctLabel: (name: string) => string;
    noEnvelopeBaseline: string;
    admitBtn: string;
    logNowBtn: string;
    wardTitle: (count: number) => string;
    lockBadge: string;
    emptyWard: string;
    releasedBadge: string;
    workShort: string;
    buyAndPrint: string;
    buyAnyway: string;
    discardUrge: string;
    resolvedTitle: string;
    statusDiscarded: string;
    statusBought: string;
    graveyardBadge: string;
    graveyardTitle: string;
    graveyardHeroLabel: string;
    graveyardEmpty: string;
    convertToJarBtn: string;
    convertedBadge: (jarName: string) => string;
    chooseJarTitle: string;
    needJarFirst: string;
  };
  recurring: {
    badge: string;
    title: string;
    subtitle: string;
    addBtn: string;
    closeBtn: string;
    namePlaceholder: string;
    amountPlaceholder: string;
    saveBtn: string;
    emptyText: string;
    lastAppliedPrefix: string;
    neverApplied: string;
    on: string;
    off: string;
    frequencies: Record<RecurringFrequency, string>;
    weekdays: [string, string, string, string, string, string, string];
  };
  autopsy: {
    badge: string;
    title: string;
    subtitle: string;
    disciplineLabel: string;
    disciplineSub: (under: number, total: number) => string;
    bestWorstLabel: string;
    bestPrefix: string;
    worstPrefix: string;
    latteLabel: string;
    survivedLabel: string;
    exportPngBtn: string;
    exportingBtn: string;
  };
  qrSync: {
    badge: string;
    title: string;
    subtitle: string;
    copyCodeBtn: string;
    copiedLabel: string;
    importBtn: string;
    modalBadge: string;
    modalTitle: string;
    modalHint: string;
    codePlaceholder: string;
    scanImageBtn: string;
    applyBtn: string;
    detectorUnsupported: string;
    invalidCodeErr: string;
  };
  clinic: {
    wizardBadge: string;
    wizardTitle: string;
    archivedStamp: string;
    cycleWindow: string;
    poolLeftover: string;
    cycleSpent: string;
    alreadySwept: string;
    startWizardBtn: string;
    step1Title: (count: number) => string;
    step1Body: string;
    step2Title: (amount: string) => string;
    skipSweep: string;
    step3Title: string;
    step3WithSweep: (amount: string, jarName: string) => string;
    step3NoSweep: string;
    cancel: string;
    nextStep: string;
    back: string;
    confirmPlan: string;
    archiveFresh: string;
    prefsBadge: string;
    prefsTitle: string;
    languageTitle: string;
    languageSub: string;
    tourTitle: string;
    tourSub: string;
    replayTourBtn: string;
    privacyTitle: string;
    privacySub: string;
    hapticsTitle: string;
    hapticsSub: string;
    workHoursTitle: string;
    workHoursSub: string;
    mealCostTitle: string;
    mealCostSub: string;
    on: string;
    off: string;
    dataBadge: string;
    dataTitle: string;
    dataSubtitle: string;
    exportCsv: string;
    backupJson: string;
    restoreJson: string;
    loadDemo: string;
    clearDemo: string;
    blankStart: string;
    wipeBtn: string;
    confirmWipeBtn: string;
    archivedCyclesTitle: (count: number) => string;
    noArchivedCycles: string;
    leftoverPrefix: string;
    spentPrefix: string;
    sweptPrefix: string;
    itemsSuffix: string;
    invalidBackupErr: string;
  };
  tour: {
    skip: string;
    back: string;
    next: string;
    finish: string;
    stepOf: (current: number, total: number) => string;
    steps: [
      TourStepCopy,
      TourStepCopy,
      TourStepCopy,
      TourStepCopy,
      TourStepCopy,
      TourStepCopy,
    ];
  };
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  id: {
    header: {
      tagline: 'Bedah impulsif, jatah harian aman.',
      replayTourAria: 'Putar ulang tur panduan',
      showNumbersAria: 'Tampilkan nominal Rupiah',
      hideNumbersAria: 'Samarkan nominal Rupiah',
      maskedLabel: 'SAMAR',
      visibleLabel: 'TERLIHAT',
    },
    loading: {
      badge: 'MEMBUKA BUKU KAS',
      subtitle: 'Memuat laci IndexedDB lokal...',
    },
    tabs: {
      ration: 'Jatah',
      receipt: 'Struk',
      vaults: 'Brankas',
      clinic: 'Klinik',
      coolingBadgeAria: (count) => `${count} barang di ruang karantina`,
    },
    undo: {
      removed: (note) => `Dihapus: "${note}"`,
      button: 'Urungkan',
    },
    notices: {
      demoLoaded: 'Data demo Rupiah siap dicoba.',
      demoCleared: 'Demo dibersihkan. Buku kas mulai bersih.',
      backupRestored: 'Cadangan JSON lokal berhasil dipulihkan.',
      ledgerWiped: 'Buku kas dikembalikan ke kondisi nol.',
      cycleArchived: 'Siklus diarsipkan. Siklus jatah baru dibuka.',
      admittedQuarantine: (name) => `"${name}" masuk ruang karantina 72 jam.`,
      loggedDirect: (name) => `"${name}" langsung tercetak ke struk hari ini.`,
      survivedUrge: (name) => `"${name}" dikubur di Kuburan Impuls.`,
      exportedFile: (filename) => `Diekspor: ${filename}`,
      sharedFile: (filename) => `Dibagikan: ${filename}`,
      quickLogged: (note, amount) => `Tercatat: ${note} (${amount})`,
      recurringApplied: (count) => `${count} beban rutin otomatis dicatat hari ini.`,
      convertedToJar: (amount, jarName) => `${amount} dialihkan ke ${jarName}.`,
      qrImported: 'Konfigurasi dari kode QR berhasil diterapkan.',
      pasteParsed: (provider) => `Terbaca otomatis dari ${provider}.`,
      pasteFailed: 'Nominal Rupiah tidak ditemukan di teks tempelan.',
    },
    defaults: {
      incomeNote: 'Pemasukan tambahan',
      expenseNote: 'Pengeluaran harian',
      quickPresets: [
        { note: 'Kopi', amount: 12_000, category: 'food' },
        { note: 'Makan', amount: 18_000, category: 'food' },
        { note: 'Bensin', amount: 20_000, category: 'transport' },
      ],
    },
    diagnosis: {
      safe: 'Nadi dompet stabil. Aman buat ngopi.',
      caution: 'Jatah menipis. Jauhkan jempol dari tombol checkout.',
      overspent: 'Sayatan kecil hari ini. Jatah besok otomatis menyesuaikan.',
    },
    ration: {
      statusLabels: {
        safe: 'JATAH STABIL',
        caution: 'JATAH MENIPIS',
        overspent: 'LEWAT BATAS',
      },
      safeTodayLabel: 'Aman Hari Ini',
      daysToPayday: (days) => `${days}h ke gajian`,
      ringRemainingLabel: 'tersisa',
      ringOverLabel: 'over',
      todayCap: 'Jatah Hari Ini',
      spentToday: 'Keluar Hari Ini',
      tomorrowEst: 'Est. Besok',
      sweepToJar: 'Sapu Sisa Hari Ini ke Celengan',
      chooseJar: 'Pilih celengan tujuan:',
      cancel: 'Batal',
      sweptStamp: (jarName) => `MASUK ${jarName.toUpperCase()}`,
      starterPrompt: 'Buku kas masih nol. Muat data demo atau atur gaji bulananmu.',
      loadDemo: 'Muat Demo',
      setupPaycheck: 'Atur Gaji',
      survivalBadge: 'MODE DARURAT TANGGAL TUA',
      survivalToggleOn: 'Darurat',
      survivalToggleAuto: 'Auto',
      survivalToggleOff: 'Normal',
      mealsLeftLabel: (count) => `Sisa ${count} porsi makan`,
      survivalMicrocopy: 'Mode bertahan hidup aktif. Fokus makan & transport dulu.',
    },
    numpad: {
      quickRepeatLabel: 'Catat Cepat 1-Ketuk',
      expenseMode: 'Pengeluaran',
      incomeMode: 'Uang Masuk',
      tapToDeduct: 'NOMINAL PENGELUARAN',
      addToPool: 'TAMBAH KE SALDO SIKLUS',
      afterLabel: 'Sisa nanti',
      idrNoCents: 'IDR (tanpa sen)',
      noteExpensePlaceholder: 'Catatan: mis. kopi susu, warteg, parkir...',
      noteIncomePlaceholder: 'Catatan: mis. freelance, refund, bonus...',
      autoTagPrefix: 'AUTO',
      incomeHint: 'Masuk ke kolam siklus ini dan menaikkan jatah harianmu.',
      printCta: 'CETAK KE STRUK',
      printedPrefix: 'TERCETAK',
      printedOk: 'OKE',
      clearAria: 'Hapus nominal',
      backspaceAria: 'Hapus satu digit',
      pasteQrisBtn: 'Tempel QRIS / Mutasi',
      pasteModalBadge: 'PARSER OFFLINE',
      pasteModalTitle: 'Tempel Notifikasi QRIS / Bank',
      pasteModalHint:
        'Mendukung GoPay, DANA, OVO, ShopeePay, BCA, BRI, Mandiri, SeaBank & struk QRIS.',
      pasteTextareaPlaceholder:
        'Contoh: Pembayaran QRIS Rp 23.500 di WARUNG KOPI JAYA berhasil...',
      pasteParseBtn: 'Ekstrak Nominal & Catatan',
      splitLabel: 'Patungan',
      splitOff: 'Sendiri',
      splitSharePreview: (n, share) => `Dibagi ${n}: porsimu ${share}`,
      survivalLockNote: 'Mode Darurat aktif: kategori Impulsif disembunyikan.',
    },
    categories: {
      food: { label: 'Makan & Minum', shortLabel: 'Makan' },
      transport: { label: 'Transportasi', shortLabel: 'Transit' },
      daily: { label: 'Kebutuhan Harian', shortLabel: 'Harian' },
      impulse: { label: 'Impulsif / Hiburan', shortLabel: 'Impulsif' },
      study: { label: 'Belajar & Kerja', shortLabel: 'Kerja' },
    },
    heatmap: {
      badge: 'KALENDER DISIPLIN',
      title: 'Peta Panas Pengeluaran Siklus',
      under: 'Aman',
      tight: 'Mepet',
      over: 'Lewat',
      empty: 'Nol',
      weekdays: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
      selectedDaySummary: (date, spent, cap) => `${date}: Keluar ${spent} (Jatah ${cap})`,
      clearDayFilter: 'Reset Filter',
    },
    latte: {
      badge: 'DETEKTOR LATTE FACTOR',
      title: 'Kebocoran Receh (<= Rp 25rb)',
      emptyText: 'Belum ada transaksi receh di bawah Rp 25.000 pada siklus ini.',
      totalLabel: 'Total Bocor',
      countLabel: 'Frekuensi',
      shareLabel: 'Porsi Belanja',
      topLeakLabel: 'Langganan',
      equivalentEnvelope: (pct, targetName) =>
        `Setara ${pct}% dari alokasi "${targetName}".`,
      equivalentMeals: (meals) => `Setara ${meals} porsi makan harian.`,
    },
    charts: {
      sevenDayBadge: '7 HARI: JATAH VS REALITA',
      sevenDayTitle: 'Batas Harian vs Pengeluaran Nyata',
      legendCap: 'Jatah',
      legendUnder: 'Aman',
      legendOver: 'Lewat',
      maxLabel: (val) => `Maks ${val}`,
      beforeCycle: ' (Sebelum Siklus)',
      capShort: 'Jatah',
      spentShort: 'Keluar',
      categoryMixBadge: 'KOMPOSISI KATEGORI',
      categoryMixTitle: 'Anatomi Pengeluaran Siklus',
      noExpensesYet: 'Belum ada pengeluaran di siklus ini',
    },
    receipt: {
      searchPlaceholder: 'Cari catatan atau nominal struk...',
      filterAll: (count) => `Semua (${count})`,
      filterIncome: 'Uang +',
      filterSweep: 'Sapuan',
      dateFilterPill: (date) => `Tanggal: ${date}`,
      blankBadge: 'GULUNGAN STRUK KOSONG',
      emptyCycle: 'Belum ada struk tercetak di siklus ini. Gunakan kasir di tab Jatah.',
      emptySearch: 'Tidak ada transaksi yang cocok dengan pencarianmu.',
      capPrefix: 'Jatah:',
      outPrefix: 'Keluar:',
      underRation: 'AMAN',
      overRation: 'OVER',
      badgeIncome: 'Masuk +',
      badgeSweep: 'Sapuan',
      deleteBtn: 'Hapus',
      cancelBtn: 'Batal',
      saveBtn: 'Simpan',
      editAmountAria: 'Ubah nominal',
      editNoteAria: 'Ubah catatan',
      itemCount: (count) => `${count} ITEM`,
      dayExpenseLabel: 'TOTAL KELUAR',
    },
    vaults: {
      jumpEnvelopes: 'Amplop',
      jumpJars: 'Celengan',
      jumpQuarantine: 'Karantina',
      jumpRecurring: 'Rutin',
    },
    envelopes: {
      badge: 'GAJI & SIKLUS',
      title: 'Parameter Kolam Bulanan',
      monthlyIncomeLabel: 'Pemasukan Bulanan (Rp)',
      paydayLabel: 'Tgl Gajian (1-31)',
      lockedTotalLabel: 'Amplop Terkunci',
      netPoolLabel: 'Kolam Jatah Bersih',
      listTitle: 'Tagihan Tetap & Dana Terkunci',
      addBtn: 'Tambah Amplop',
      closeBtn: 'Tutup',
      namePlaceholder: 'Nama (mis. Uang Kuliah / Kos)',
      amountPlaceholder: 'Nominal (Rp)',
      kindBill: 'Tagihan Tetap',
      kindSinking: 'Dana Cadangan',
      saveBtn: 'Simpan Amplop',
      cancelBtn: 'Batal',
      emptyText: 'Belum ada amplop terkunci. Seluruh pemasukan masuk ke jatah harian.',
      perCycle: '/ siklus',
      on: 'AKTIF',
      off: 'MATI',
    },
    jars: {
      badge: 'CELENGAN TARGET',
      title: 'Tabungan Sisa Jatah',
      newJarBtn: 'Celengan Baru',
      closeBtn: 'Tutup',
      goalPlaceholder: 'Target (mis. Baterai Laptop Darurat)',
      targetPlaceholder: 'Target (Rp)',
      initialPlaceholder: 'Terkumpul (Rp)',
      createBtn: 'Buat Celengan Target',
      emptyText: 'Belum ada celengan. Buat satu untuk menampung sisa jatah harianmu.',
      goalDone: 'Target tercapai. Resep tuntas.',
      etaText: (days, avgStr) => `Estimasi ${days} hari lagi (rata-rata surplus ${avgStr}/h)`,
      etaPaused: 'Estimasi dijeda — kumpulkan surplus 7 hari untuk proyeksi.',
      depositBtn: '+ Setor',
      depositAmountPlaceholder: 'Nominal (Rp)',
      addDepositBtn: 'Tambah',
    },
    quarantine: {
      badge: 'RUANG KARANTINA 72 JAM',
      title: 'Perlu Beli Ini Nggak?',
      subtitle: 'Karantina 72 jam. Biarkan dorongan impulsif reda sendiri.',
      urgesSurvived: 'Impuls Selamat',
      itemPlaceholder: 'Barang (mis. Keyboard mekanikal)',
      pricePlaceholder: 'Harga (Rp)',
      verdictApproved: 'LOLOS BEDAH',
      verdictQuarantine: 'KARANTINA 72 JAM',
      reasonZero: 'Sayatan nol Rupiah. Dompet tetap utuh.',
      reasonApproved: 'Masuk akal untuk sisa jatah hari ini tanpa mengorbankan besok.',
      reasonQuarantine: 'Masuk ruang dingin 72 jam. Biarkan keinginan diuji waktu.',
      dailyDropLabel: (daysLeft) => `Potong Jatah (${daysLeft}h tersisa)`,
      perDay: '/hari',
      workHoursLabel: 'Setara Jam Kerja',
      workHoursUnit: 'jam',
      basedOnHours: (hours) => `Hitungan ${hours} jam/bulan`,
      daysOfFoodLabel: 'Setara Hari Makan',
      daysOfFoodVal: (days) => `${days} hari`,
      envelopePctLabel: (name) => `% dari "${name}"`,
      noEnvelopeBaseline: 'Belum ada amplop pembanding',
      admitBtn: 'Masukkan Karantina 72j',
      logNowBtn: 'Catat Beli Sekarang',
      wardTitle: (count) => `Ruang Dingin (${count})`,
      lockBadge: 'KUNCI 72:00:00',
      emptyWard: 'Bangsal karantina kosong. Uji barang checkout di atas sebelum membeli.',
      releasedBadge: 'SIAP DIPUTUSKAN',
      workShort: 'jam kerja',
      buyAndPrint: 'Beli & Cetak',
      buyAnyway: 'Tunggu 72j',
      discardUrge: 'Kubur ke Impuls',
      resolvedTitle: 'Riwayat Keputusan',
      statusDiscarded: 'DIBATALKAN',
      statusBought: 'DIBELI',
      graveyardBadge: 'KUBURAN BARANG BATAL BELI',
      graveyardTitle: 'Total Impuls Terselamatkan',
      graveyardHeroLabel: 'Uang Batal Keluar',
      graveyardEmpty: 'Belum ada barang batal beli. Barang dari Karantina 72j akan dikubur di sini.',
      convertToJarBtn: 'Ubah Jadi Tabungan Celengan',
      convertedBadge: (jarName) => `Disimpan -> ${jarName}`,
      chooseJarTitle: 'Pilih Celengan Tujuan',
      needJarFirst: 'Buat minimal 1 Celengan dulu di panel atas untuk menyimpan uang ini.',
    },
    recurring: {
      badge: 'BEBAN RUTIN OTOMATIS',
      title: 'Aturan Potong Berkala',
      subtitle: 'Otomatis dicatat sekali per tanggal jatuh tempo saat aplikasi dibuka.',
      addBtn: 'Tambah Aturan',
      closeBtn: 'Tutup',
      namePlaceholder: 'Nama (mis. Parkir Kerja / Bensin)',
      amountPlaceholder: 'Nominal (Rp)',
      saveBtn: 'Simpan Aturan',
      emptyText: 'Belum ada potongan rutin otomatis.',
      lastAppliedPrefix: 'Terakhir dicatat:',
      neverApplied: 'Belum pernah jalan',
      on: 'AKTIF',
      off: 'MATI',
      frequencies: {
        daily: 'Setiap Hari',
        weekdays: 'Sen–Jum',
        mon_sat: 'Sen–Sab',
        weekly: 'Mingguan',
      },
      weekdays: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
    },
    autopsy: {
      badge: 'OTOPSI AKHIR SIKLUS',
      title: 'Ringkasan Kesehatan Dompet',
      subtitle: 'Ekspor kartu PNG Risograph siap bagikan untuk evaluasi bulan ini.',
      disciplineLabel: 'Skor Disiplin',
      disciplineSub: (under, total) => `${under}/${total} hari aman`,
      bestWorstLabel: 'Hari Terbaik / Terboros',
      bestPrefix: 'Hemat:',
      worstPrefix: 'Boros:',
      latteLabel: 'Latte Factor',
      survivedLabel: 'Impuls Batal Beli',
      exportPngBtn: 'Ekspor Kartu Autopsy (.PNG)',
      exportingBtn: 'Merender PNG...',
    },
    qrSync: {
      badge: 'TRANSFER QR TANPA CLOUD',
      title: 'Sinkronisasi QR Offline',
      subtitle: 'Pindahkan gaji, amplop, celengan, dan aturan rutin antar perangkat tanpa server.',
      copyCodeBtn: 'Salin Kode Sinkron',
      copiedLabel: 'Tersalin',
      importBtn: 'Impor dari QR / Kode',
      modalBadge: 'IMPOR QR OFFLINE',
      modalTitle: 'Tempel Kode atau Pindai Gambar QR',
      modalHint:
        'Tempel kode berawalan WLT2: dari perangkat lain atau pilih tangkapan layar QR.',
      codePlaceholder: 'Tempel kode WLT2:... di sini',
      scanImageBtn: 'Pilih Gambar QR',
      applyBtn: 'Terapkan Pengaturan',
      detectorUnsupported:
        'Browser ini belum mendukung pemindaian gambar QR otomatis. Silakan tempel kode WLT2: langsung.',
      invalidCodeErr: 'Kode sinkronisasi QR tidak valid.',
    },
    clinic: {
      wizardBadge: 'WIZARD TUTUP BUKU',
      wizardTitle: 'Tutup & Arsipkan Siklus',
      archivedStamp: 'SIKLUS DIARSIPKAN',
      cycleWindow: 'Rentang Siklus',
      poolLeftover: 'Sisa Kolam',
      cycleSpent: 'Total Keluar',
      alreadySwept: 'Sudah Disapu',
      startWizardBtn: 'Mulai Wizard Tutup Siklus',
      step1Title: (count) => `Langkah 1/3 · Tinjau Siklus (${count} catatan)`,
      step1Body:
        'Mengarsipkan akan mengunci siklus ini ke riwayat buku kas tanpa menghapus Amplop Tetap, Celengan, Kuburan Impuls, dan Karantina 72 jam.',
      step2Title: (amount) => `Langkah 2/3 · Sapu Sisa ${amount} ke Celengan?`,
      skipSweep: 'Lewati Sapuan',
      step3Title: 'Langkah 3/3 · Segel & Buka Siklus Baru',
      step3WithSweep: (amount, jarName) =>
        `Menyapu ${amount} ke ${jarName} lalu mereset kolam jatah harian ke siklus baru.`,
      step3NoSweep: 'Mengarsipkan siklus ini tanpa menyapu sisa dan membuka buku kas baru.',
      cancel: 'Batal',
      nextStep: 'Lanjut',
      back: 'Kembali',
      confirmPlan: 'Konfirmasi',
      archiveFresh: 'Arsipkan & Mulai Baru',
      prefsBadge: 'PREFERENSI KLINIK',
      prefsTitle: 'Pengaturan Perangkat',
      languageTitle: 'Bahasa Antarmuka',
      languageSub: 'Ganti instan antara Bahasa Indonesia & English',
      tourTitle: 'Tur Panduan Interaktif',
      tourSub: 'Lihat ulang 6 langkah fitur Walletomy v2.0',
      replayTourBtn: 'Putar Tur',
      privacyTitle: 'Mode Privasi (Rp •••.•••)',
      privacySub: 'Samarkan seluruh nominal saat di tempat umum',
      hapticsTitle: 'Getar Taktil',
      hapticsSub: 'Umpan balik ketukan tombol kasir & stempel',
      workHoursTitle: 'Jam Kerja / Bulan',
      workHoursSub: 'Untuk konversi harga barang ke jam kerja',
      mealCostTitle: 'Estimasi Harga 1x Makan (Rp)',
      mealCostSub: 'Untuk menghitung sisa porsi saat Mode Darurat',
      on: 'AKTIF',
      off: 'MATI',
      dataBadge: 'TANPA CLOUD · 100% LOKAL',
      dataTitle: 'Kepemilikan Data & Ekspor',
      dataSubtitle:
        'Semua data tersimpan di IndexedDB perangkatmu. Ekspor atau pulihkan kapan saja.',
      exportCsv: 'Ekspor .CSV (Excel)',
      backupJson: 'Cadangkan .JSON Lengkap',
      restoreJson: 'Pulihkan Cadangan .JSON',
      loadDemo: 'Muat Data Demo Rupiah',
      clearDemo: 'Hapus Demo -> Kosong',
      blankStart: 'Mulai dari nol sepenuhnya',
      wipeBtn: 'Kosongkan Kas',
      confirmWipeBtn: 'Yakin Hapus',
      archivedCyclesTitle: (count) => `Arsip Siklus (${count})`,
      noArchivedCycles:
        'Belum ada siklus yang diarsipkan. Jalankan Wizard Tutup Siklus di atas saat gajian tiba.',
      leftoverPrefix: 'Sisa:',
      spentPrefix: 'Keluar:',
      sweptPrefix: 'Disapu:',
      itemsSuffix: 'item',
      invalidBackupErr: 'File cadangan JSON tidak dapat dibaca.',
    },
    tour: {
      skip: 'Lewati',
      back: 'Kembali',
      next: 'Lanjut',
      finish: 'Selesai',
      stepOf: (current, total) => `${current}/${total}`,
      steps: [
        {
          title: 'Cincin Jatah & Mode Darurat',
          body: 'Ini batas aman jajanmu hari ini. Saat tanggal tua, Mode Darurat aktif otomatis dan menghitung sisa porsi makanmu.',
        },
        {
          title: 'Tempel QRIS, Patungan & Kasir',
          body: 'Tempel notifikasi GoPay/BCA/QRIS otomatis, bagi tagihan patungan (÷N), atau ketuk tombol 000 untuk input super cepat.',
        },
        {
          title: 'Jatah Menyesuaikan Otomatis',
          body: 'Hemat hari ini menaikkan jatah besok. Jika kebablasan, jatah sisa hari berikutnya otomatis dikalibrasi ulang.',
        },
        {
          title: 'Peta Panas & Latte Factor',
          body: 'Ketuk tanggal pada kalender disiplin untuk memfilter struk dan lacak kebocoran jajan receh <= Rp 25rb.',
        },
        {
          title: 'Karantina 72j & Kuburan Impuls',
          body: 'Tahan godaan 72 jam, lihat biaya peluangnya, lalu kubur barang batal beli untuk dialihkan jadi tabungan nyata.',
        },
        {
          title: 'Kartu Autopsy PNG & QR Offline',
          body: 'Ekspor kartu evaluasi siklus PNG yang rapi dan pindahkan pengaturan antar perangkat via kode QR terkompresi.',
        },
      ],
    },
  },
  en: {
    header: {
      tagline: 'Surgical removal of impulse spending.',
      replayTourAria: 'Replay guided walkthrough',
      showNumbersAria: 'Show Rupiah figures',
      hideNumbersAria: 'Mask Rupiah figures',
      maskedLabel: 'MASKED',
      visibleLabel: 'VISIBLE',
    },
    loading: {
      badge: 'OPENING LEDGER',
      subtitle: 'Loading local IndexedDB drawer...',
    },
    tabs: {
      ration: 'Ration',
      receipt: 'Receipt',
      vaults: 'Vaults',
      clinic: 'Clinic',
      coolingBadgeAria: (count) => `${count} items in cooling ward`,
    },
    undo: {
      removed: (note) => `Removed "${note}"`,
      button: 'Undo',
    },
    notices: {
      demoLoaded: 'Realistic Rupiah demo loaded.',
      demoCleared: 'Demo cleared. Clean starter ledger.',
      backupRestored: 'Local JSON backup restored.',
      ledgerWiped: 'Ledger wiped to zero starter state.',
      cycleArchived: 'Cycle archived. Fresh ration cycle opened.',
      admittedQuarantine: (name) => `Admitted "${name}" to 72h cooling ward.`,
      loggedDirect: (name) => `Printed "${name}" directly to today's receipt.`,
      survivedUrge: (name) => `Buried "${name}" in the Impulse Graveyard.`,
      exportedFile: (filename) => `Exported ${filename}`,
      sharedFile: (filename) => `Shared ${filename}`,
      quickLogged: (note, amount) => `Logged ${note} (${amount})`,
      recurringApplied: (count) => `Auto-applied ${count} recurring burn rule(s) today.`,
      convertedToJar: (amount, jarName) => `Converted ${amount} into ${jarName}.`,
      qrImported: 'Offline QR configuration imported.',
      pasteParsed: (provider) => `Auto-parsed from ${provider}.`,
      pasteFailed: 'No IDR amount found in pasted text.',
    },
    defaults: {
      incomeNote: 'Extra cash inflow',
      expenseNote: 'Cash ration item',
      quickPresets: [
        { note: 'Coffee', amount: 12_000, category: 'food' },
        { note: 'Lunch', amount: 18_000, category: 'food' },
        { note: 'Fuel', amount: 20_000, category: 'transport' },
      ],
    },
    diagnosis: {
      safe: 'Vitals steady. Wallet survived another coffee.',
      caution: 'Ration thinning. Step away from the checkout button.',
      overspent: 'Minor incision today. Tomorrow recalibrates automatically.',
    },
    ration: {
      statusLabels: {
        safe: 'RATION STEADY',
        caution: 'RATION THINNING',
        overspent: 'OVER RATION',
      },
      safeTodayLabel: 'Safe Today',
      daysToPayday: (days) => `${days}d to payday`,
      ringRemainingLabel: 'left',
      ringOverLabel: 'over',
      todayCap: "Today's Cap",
      spentToday: 'Spent Today',
      tomorrowEst: 'Tomorrow Est.',
      sweepToJar: "Sweep Today's Leftover to Jar",
      chooseJar: 'Choose destination jar:',
      cancel: 'Cancel',
      sweptStamp: (jarName) => `SWEPT TO ${jarName.toUpperCase()}`,
      starterPrompt: 'Blank ledger at Rp 0. Try demo numbers or set your paycheck.',
      loadDemo: 'Load Demo',
      setupPaycheck: 'Paycheck',
      survivalBadge: 'SURVIVAL RATION MODE',
      survivalToggleOn: 'Survival',
      survivalToggleAuto: 'Auto',
      survivalToggleOff: 'Normal',
      mealsLeftLabel: (count) => `${count} meals left`,
      survivalMicrocopy: 'Survival lockdown active. Essentials & transit first.',
    },
    numpad: {
      quickRepeatLabel: '1-Tap Quick Log',
      expenseMode: 'Expense',
      incomeMode: 'Extra Cash',
      tapToDeduct: 'TAP AMOUNT TO DEDUCT',
      addToPool: 'ADD TO CYCLE POOL',
      afterLabel: 'After',
      idrNoCents: 'IDR (no cents)',
      noteExpensePlaceholder: 'Note: e.g. coffee, lunch, parking...',
      noteIncomePlaceholder: 'Note: e.g. freelance, refund, bonus...',
      autoTagPrefix: 'AUTO',
      incomeHint: "Adds directly to this cycle's daily pool and boosts remaining rations.",
      printCta: 'PRINT TO RECEIPT',
      printedPrefix: 'PRINTED',
      printedOk: 'OK',
      clearAria: 'Clear amount',
      backspaceAria: 'Delete last digit',
      pasteQrisBtn: 'Paste QRIS / Bank',
      pasteModalBadge: 'OFFLINE PARSER',
      pasteModalTitle: 'Paste QRIS / E-Wallet Receipt',
      pasteModalHint:
        'Supports GoPay, DANA, OVO, ShopeePay, BCA, BRI, Mandiri, SeaBank & QRIS slips.',
      pasteTextareaPlaceholder:
        'e.g. Pembayaran QRIS Rp 23.500 di WARUNG KOPI JAYA berhasil...',
      pasteParseBtn: 'Extract Amount & Note',
      splitLabel: 'Split',
      splitOff: 'Solo',
      splitSharePreview: (n, share) => `Split ÷${n}: your share ${share}`,
      survivalLockNote: 'Survival Mode active: Impulse / Fun category locked.',
    },
    categories: {
      food: { label: 'Food & Drink', shortLabel: 'Food' },
      transport: { label: 'Transport', shortLabel: 'Transit' },
      daily: { label: 'Daily Needs', shortLabel: 'Daily' },
      impulse: { label: 'Impulse / Fun', shortLabel: 'Impulse' },
      study: { label: 'Study & Work', shortLabel: 'Work' },
    },
    heatmap: {
      badge: 'DISCIPLINE CALENDAR',
      title: 'Cycle Spend Heatmap',
      under: 'Under',
      tight: 'Tight',
      over: 'Over',
      empty: 'Zero',
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      selectedDaySummary: (date, spent, cap) => `${date}: Spent ${spent} (Cap ${cap})`,
      clearDayFilter: 'Show All',
    },
    latte: {
      badge: 'LATTE FACTOR DETECTOR',
      title: 'Micro-Spend Leaks (<= Rp 25k)',
      emptyText: 'No micro-expenses under Rp 25.000 logged in this cycle yet.',
      totalLabel: 'Leak Total',
      countLabel: 'Count',
      shareLabel: 'Share of Spend',
      topLeakLabel: 'Top Habit',
      equivalentEnvelope: (pct, targetName) =>
        `Equals ${pct}% of your "${targetName}" allocation.`,
      equivalentMeals: (meals) => `Equivalent to ${meals} daily meals.`,
    },
    charts: {
      sevenDayBadge: '7-DAY RATION VS REALITY',
      sevenDayTitle: 'Daily Cap vs Actual Outflow',
      legendCap: 'Cap',
      legendUnder: 'Under',
      legendOver: 'Over',
      maxLabel: (val) => `Max ${val}`,
      beforeCycle: ' (Before Cycle)',
      capShort: 'Cap',
      spentShort: 'Spent',
      categoryMixBadge: 'CATEGORY MIX',
      categoryMixTitle: 'Cycle Expense Anatomy',
      noExpensesYet: 'No cycle expenses logged yet',
    },
    receipt: {
      searchPlaceholder: 'Search receipt note or amount...',
      filterAll: (count) => `All (${count})`,
      filterIncome: 'Extra Cash',
      filterSweep: 'Sweeps',
      dateFilterPill: (date) => `Date: ${date}`,
      blankBadge: 'BLANK THERMAL ROLL',
      emptyCycle: 'No receipts printed in this cycle yet. Use the Ration cash register.',
      emptySearch: 'No entries match your current search or filter.',
      capPrefix: 'Cap:',
      outPrefix: 'Out:',
      underRation: 'UNDER RATION',
      overRation: 'OVER RATION',
      badgeIncome: 'Cash +',
      badgeSweep: 'Sweep',
      deleteBtn: 'Delete',
      cancelBtn: 'Cancel',
      saveBtn: 'Save',
      editAmountAria: 'Edit amount',
      editNoteAria: 'Edit note',
      itemCount: (count) => `${count} ${count === 1 ? 'ITEM' : 'ITEMS'}`,
      dayExpenseLabel: 'DAY EXPENSE',
    },
    vaults: {
      jumpEnvelopes: 'Envelopes',
      jumpJars: 'Jars',
      jumpQuarantine: '72h Ward',
      jumpRecurring: 'Recurring',
    },
    envelopes: {
      badge: 'PAYCHECK & CYCLE',
      title: 'Monthly Pool Parameters',
      monthlyIncomeLabel: 'Monthly Income (Rp)',
      paydayLabel: 'Payday (1-31)',
      lockedTotalLabel: 'Locked Envelopes',
      netPoolLabel: 'Net Ration Pool',
      listTitle: 'Fixed Bills & Sinking Funds',
      addBtn: 'Add Envelope',
      closeBtn: 'Close',
      namePlaceholder: 'Name (e.g. Tuition Fund)',
      amountPlaceholder: 'Amount (Rp)',
      kindBill: 'Fixed Bill',
      kindSinking: 'Sinking Fund',
      saveBtn: 'Save Envelope',
      cancelBtn: 'Cancel',
      emptyText: 'No envelopes locked. Every Rupiah of income enters your daily ration pool.',
      perCycle: '/ cycle',
      on: 'ON',
      off: 'OFF',
    },
    jars: {
      badge: 'MILESTONE JARS',
      title: 'Surplus Savings Jars',
      newJarBtn: 'New Jar',
      closeBtn: 'Close',
      goalPlaceholder: 'Goal (e.g. Emergency Laptop Battery)',
      targetPlaceholder: 'Target (Rp)',
      initialPlaceholder: 'Saved so far (Rp)',
      createBtn: 'Create Milestone Jar',
      emptyText: 'No savings jars yet. Add one to sweep daily leftovers into concrete goals.',
      goalDone: 'Goal filled. Prescription complete.',
      etaText: (days, avgStr) => `ETA ${days} days at ${avgStr}/d 7d avg surplus`,
      etaPaused: 'ETA paused — build a 7-day surplus to project completion.',
      depositBtn: '+ Deposit',
      depositAmountPlaceholder: 'Amount (Rp)',
      addDepositBtn: 'Add',
    },
    quarantine: {
      badge: '72H COOLING WARD',
      title: 'Should I Buy This?',
      subtitle: '72-hour cooling ward. Let the urge die naturally.',
      urgesSurvived: 'Urges Survived',
      itemPlaceholder: 'Item (e.g. Mechanical keyboard)',
      pricePlaceholder: 'Price (Rp)',
      verdictApproved: 'SURVIVAL APPROVED',
      verdictQuarantine: 'QUARANTINE 72H',
      reasonZero: 'Zero Rupiah incision. Wallet stays untouched.',
      reasonApproved: "Fits today's remaining ration without amputating tomorrow.",
      reasonQuarantine: '72-hour cooling ward. Let the urge die naturally.',
      dailyDropLabel: (daysLeft) => `Daily Ration Drop (${daysLeft}d left)`,
      perDay: '/day',
      workHoursLabel: 'Cost in Work Hours',
      workHoursUnit: 'hrs',
      basedOnHours: (hours) => `Based on ${hours}h/month`,
      daysOfFoodLabel: 'Days of Food Eq.',
      daysOfFoodVal: (days) => `${days} days`,
      envelopePctLabel: (name) => `% of "${name}"`,
      noEnvelopeBaseline: 'No active envelope baseline',
      admitBtn: 'Admit to 72h Cooling Ward',
      logNowBtn: 'Log Purchase Now',
      wardTitle: (count) => `Cooling Ward (${count})`,
      lockBadge: '72:00:00 LOCK',
      emptyWard: 'Ward beds are empty. Admit an impulse checkout above before spending.',
      releasedBadge: 'RELEASED',
      workShort: 'h work',
      buyAndPrint: 'Buy & Print',
      buyAnyway: 'Cooling',
      discardUrge: 'Bury in Graveyard',
      resolvedTitle: 'Resolved Cases',
      statusDiscarded: 'DISCARDED',
      statusBought: 'BOUGHT',
      graveyardBadge: 'IMPULSE GRAVEYARD',
      graveyardTitle: 'Total Impulses Survived',
      graveyardHeroLabel: 'Cash Saved From Urges',
      graveyardEmpty: 'No buried impulses yet. Discard urges from the 72h ward to record wins here.',
      convertToJarBtn: 'Convert Saved Cash into Savings Jar',
      convertedBadge: (jarName) => `Saved -> ${jarName}`,
      chooseJarTitle: 'Choose Destination Jar',
      needJarFirst: 'Create at least 1 Savings Jar above before converting saved impulse cash.',
    },
    recurring: {
      badge: 'RECURRING BURN RULES',
      title: 'Scheduled Auto-Deductions',
      subtitle: 'Auto-logged once per due date when you open the app.',
      addBtn: 'Add Rule',
      closeBtn: 'Close',
      namePlaceholder: 'Name (e.g. Office Parking / Fuel)',
      amountPlaceholder: 'Amount (Rp)',
      saveBtn: 'Save Rule',
      emptyText: 'No recurring burn rules configured yet.',
      lastAppliedPrefix: 'Last applied:',
      neverApplied: 'Not yet applied',
      on: 'ON',
      off: 'OFF',
      frequencies: {
        daily: 'Daily',
        weekdays: 'Mon–Fri',
        mon_sat: 'Mon–Sat',
        weekly: 'Weekly',
      },
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
    autopsy: {
      badge: 'END-OF-CYCLE AUTOPSY',
      title: 'Cycle Health Summary',
      subtitle: 'Export a crisp Risograph PNG report card to share or archive.',
      disciplineLabel: 'Discipline Score',
      disciplineSub: (under, total) => `${under}/${total} days under cap`,
      bestWorstLabel: 'Best / Worst Weekday',
      bestPrefix: 'Best:',
      worstPrefix: 'Worst:',
      latteLabel: 'Latte Factor',
      survivedLabel: 'Impulses Survived',
      exportPngBtn: 'Export Autopsy Card (.PNG)',
      exportingBtn: 'Rendering PNG...',
    },
    qrSync: {
      badge: 'ZERO-CLOUD QR TRANSFER',
      title: 'Offline QR Sync',
      subtitle: 'Transfer paycheck config, envelopes, jars & recurring rules across devices.',
      copyCodeBtn: 'Copy Sync Code',
      copiedLabel: 'Copied',
      importBtn: 'Import QR / Code',
      modalBadge: 'OFFLINE QR IMPORT',
      modalTitle: 'Paste Sync Code or Scan QR Image',
      modalHint:
        'Paste a WLT2: sync string from another device or pick a QR screenshot.',
      codePlaceholder: 'Paste WLT2:... sync code here',
      scanImageBtn: 'Pick QR Image',
      applyBtn: 'Apply Setup',
      detectorUnsupported:
        'This browser does not support automatic QR image scanning. Please paste the WLT2: code directly.',
      invalidCodeErr: 'Invalid QR sync code.',
    },
    clinic: {
      wizardBadge: 'PAYDAY RESET WIZARD',
      wizardTitle: 'Close & Archive Current Cycle',
      archivedStamp: 'CYCLE ARCHIVED',
      cycleWindow: 'Cycle Window',
      poolLeftover: 'Pool Leftover',
      cycleSpent: 'Cycle Spent',
      alreadySwept: 'Already Swept',
      startWizardBtn: 'Start Payday Reset Wizard',
      step1Title: (count) => `Step 1/3 · Review Cycle (${count} entries)`,
      step1Body:
        'Archiving seals this cycle into your historical ledger while keeping all Fixed Envelopes, Savings Jars, Impulse Graveyard, and 72h Quarantine items intact.',
      step2Title: (amount) => `Step 2/3 · Sweep ${amount} Surplus?`,
      skipSweep: 'Skip Sweep',
      step3Title: 'Step 3/3 · Seal & Open Fresh Cycle',
      step3WithSweep: (amount, jarName) =>
        `Sweeps ${amount} into ${jarName} and resets the daily ration pool.`,
      step3NoSweep: 'Archives current cycle without sweeping surplus and starts a clean ledger.',
      cancel: 'Cancel',
      nextStep: 'Next Step',
      back: 'Back',
      confirmPlan: 'Confirm Plan',
      archiveFresh: 'Archive & Start Fresh',
      prefsBadge: 'CLINIC PREFERENCES',
      prefsTitle: 'Bedside Settings',
      languageTitle: 'Interface Language',
      languageSub: 'Instant switch between Indonesian & English',
      tourTitle: 'Interactive Guided Tour',
      tourSub: 'Replay the 6-step Walletomy v2.0 walkthrough',
      replayTourBtn: 'Replay Tour',
      privacyTitle: 'Privacy Blur (Rp •••.•••)',
      privacySub: 'Mask all balances in public places',
      hapticsTitle: 'Tactile Haptics',
      hapticsSub: 'Numpad clicks and stamp feedback',
      workHoursTitle: 'Work Hours / Month',
      workHoursSub: 'Used to convert price tags into work hours',
      mealCostTitle: 'Est. Single Meal Cost (Rp)',
      mealCostSub: 'Used to show Meals Left in Survival Mode',
      on: 'ON',
      off: 'OFF',
      dataBadge: 'ZERO CLOUD · LOCAL ONLY',
      dataTitle: 'Data Ownership & Exports',
      dataSubtitle: "Everything stays in your device's IndexedDB drawer. Export or restore anytime.",
      exportCsv: 'Export .CSV (UTF-8 BOM)',
      backupJson: 'Backup Full .JSON',
      restoreJson: 'Restore .JSON Backup',
      loadDemo: 'Load Realistic Demo Data',
      clearDemo: 'Clear Demo -> Blank',
      blankStart: 'Start completely blank',
      wipeBtn: 'Wipe Ledger',
      confirmWipeBtn: 'Confirm Wipe',
      archivedCyclesTitle: (count) => `Archived Cycles (${count})`,
      noArchivedCycles:
        'No archived payday cycles yet. Complete the Payday Reset Wizard above when a month closes.',
      leftoverPrefix: 'Leftover:',
      spentPrefix: 'Spent:',
      sweptPrefix: 'Swept:',
      itemsSuffix: 'items',
      invalidBackupErr: 'Unable to parse backup file.',
    },
    tour: {
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      finish: 'Finish',
      stepOf: (current, total) => `${current}/${total}`,
      steps: [
        {
          title: 'Safe-to-Spend Ring & Survival Mode',
          body: 'Your daily safe spending cap—not raw bank balance. When funds get tight, Survival Mode locks impulse spending and tracks meals left.',
        },
        {
          title: 'Smart QRIS Paste, Split-Bill & Numpad',
          body: 'Paste GoPay/BCA/QRIS notifications to auto-fill, toggle Split (÷N) for shared meals, or use the 000 key for 2-tap thousands.',
        },
        {
          title: 'Self-Healing Rollover',
          body: 'Saving today boosts tomorrow’s ration. Overspending gently recalibrates remaining days automatically.',
        },
        {
          title: 'Spend Heatmap & Latte Factor',
          body: 'Tap any day on the cycle heatmap to filter receipts and spot small <= Rp 25k leaks draining your goals.',
        },
        {
          title: '72h Quarantine & Impulse Graveyard',
          body: 'Cool down impulse buys for 72h, inspect their food & tuition cost, and bury discarded urges into real savings jars.',
        },
        {
          title: 'Cycle Autopsy PNG & Offline QR Sync',
          body: 'Export a Risograph Cycle Autopsy PNG card and transfer setups between devices with compressed offline QR codes.',
        },
      ],
    },
  },
};

export function getDict(currentLang: Lang = lang.value): Translations {
  return TRANSLATIONS[currentLang];
}

export function getCategoryLabel(
  category: CategoryId,
  short = false,
  currentLang: Lang = lang.value
): string {
  const entry = TRANSLATIONS[currentLang].categories[category];
  return short ? entry.shortLabel : entry.label;
}

export function getDiagnosisCopy(
  status: RationHealthStatus,
  currentLang: Lang = lang.value
): string {
  return TRANSLATIONS[currentLang].diagnosis[status];
}
