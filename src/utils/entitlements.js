import { db } from "../db/database";

export const PLANS = {
  BASIC: "BASIC",
  PRO: "PRO",
  CLOUD: "CLOUD",
};

export function getPlan() {
  try {
    const row = db.getFirstSync(`SELECT plan FROM license WHERE id=1`);
    const p = (row?.plan || "BASIC").toUpperCase();
    if (p === "PRO" || p === "CLOUD") return p;
    return "BASIC";
  } catch (e) {
    return "BASIC";
  }
}

export function isPro(plan) {
  return plan === PLANS.PRO || plan === PLANS.CLOUD;
}

export function isCloud(plan) {
  return plan === PLANS.CLOUD;
}

export function entitlements(plan) {
  const pro = isPro(plan);
  const cloud = isCloud(plan);

  return {
    plan,

    // ✅ BASIC features (العادي)
    canCustomers: true,
    canItems: true,
    canInvoices: true,

    // ⭐ PRO features (المميز)
    canBarcode: pro,
    canDebt: pro,
    canStock: pro,
    canReports: pro,
    canExport: pro,

    // ☁️ CLOUD features (لاحقاً)
    canCloudSync: cloud,
    canMultiDevice: cloud,
    canCloudBackup: cloud,
  };
}
