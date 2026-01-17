import { db } from "../db/database";

export const APP_MODES = {
  DISTRIBUTOR: "DISTRIBUTOR",
  LEDGER: "LEDGER",
  ACCOUNTING: "ACCOUNTING",
  PROJECTS: "PROJECTS", // ✅ NEW
};

export function getAppMode() {
  const row = db.getFirstSync(`SELECT value FROM meta WHERE key = 'app_mode'`);
  const v = row?.value ? String(row.value) : "";
  if (v === APP_MODES.DISTRIBUTOR || v === APP_MODES.LEDGER || v === APP_MODES.ACCOUNTING) return v;
  return null;
}

export function setAppMode(mode) {
  if (!mode) throw new Error("mode is required");
  db.runSync(
    `INSERT OR REPLACE INTO meta (key, value) VALUES ('app_mode', ?)`,
    [String(mode)]
  );
}

export function clearAppMode() {
  db.runSync(`DELETE FROM meta WHERE key = 'app_mode'`);
}

export function modeLabel(mode) {
  if (mode === APP_MODES.DISTRIBUTOR) return "موزّع";
  if (mode === APP_MODES.LEDGER) return "دفتر ديون";
  if (mode === APP_MODES.ACCOUNTING) return "محاسبة";
    if (mode === APP_MODES.PROJECTS) return "المشاريع / المقاولات"; // ✅ NEW

  return "غير محدد";
}

export function modeDescription(mode) {
  if (mode === APP_MODES.DISTRIBUTOR) {
    return "بيع سريع للمندوب/السيارة: فواتير + مخزون + باركود + تقارير.";
  }
  if (mode === APP_MODES.LEDGER) {
    return "دفتر ديون للمحل: زبائن + رصيد + دفعات + متابعة الديون بسهولة.";
  }
  if (mode === APP_MODES.ACCOUNTING) {
    return "تقارير وأرباح: تحليل المبيعات والربح وأفضل الزبائن والمنتجات.";
  }
    if (mode === APP_MODES.PROJECTS)
        return "تتبع مصاريف ودفعات كل شقة/مشروع ومعرفة الربح والخسارة"; // ✅ NEW

  return "";
}
