import { db } from "../../db/database";

/**
 * Utilities: date ranges in ISO (works with stored ISO strings)
 */
function startOfDayISO(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.toISOString();
}

function endOfDayISO(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x.toISOString();
}

function startOfMonthISO(d = new Date()) {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x.toISOString();
}

export function getRangePreset(preset = "TODAY") {
  const now = new Date();
  if (preset === "TODAY") {
    return { fromISO: startOfDayISO(now), toISO: endOfDayISO(now) };
  }
  if (preset === "LAST_7") {
    const from = new Date(now);
    from.setDate(from.getDate() - 6);
    return { fromISO: startOfDayISO(from), toISO: endOfDayISO(now) };
  }
  if (preset === "THIS_MONTH") {
    return { fromISO: startOfMonthISO(now), toISO: endOfDayISO(now) };
  }
  return { fromISO: startOfDayISO(now), toISO: endOfDayISO(now) };
}

/**
 * BASIC: Sales summary from invoices
 */
export function reportSalesSummary({ fromISO, toISO } = {}) {
  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(total), 0) AS total_sales,
       COALESCE(SUM(paid_amount), 0) AS total_paid,
       COALESCE(COUNT(*), 0) AS invoices_count,
       COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN 1 ELSE 0 END), 0) AS paid_count,
       COALESCE(SUM(CASE WHEN payment_status = 'UNPAID' THEN 1 ELSE 0 END), 0) AS unpaid_count,
       COALESCE(SUM(CASE WHEN payment_status = 'PARTIAL' THEN 1 ELSE 0 END), 0) AS partial_count
     FROM invoices
     WHERE deleted_at IS NULL
       AND created_at >= ?
       AND created_at <= ?`,
    [fromISO, toISO]
  );

  return {
    total_sales: Number(row?.total_sales ?? 0),
    total_paid: Number(row?.total_paid ?? 0),
    invoices_count: Number(row?.invoices_count ?? 0),
    paid_count: Number(row?.paid_count ?? 0),
    unpaid_count: Number(row?.unpaid_count ?? 0),
    partial_count: Number(row?.partial_count ?? 0),
  };
}

/**
 * PRO: Profit summary using invoice_items + items.cost
 */
export function reportProfitSummary({ fromISO, toISO } = {}) {
  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(ii.unit_price * ii.qty), 0) AS revenue_lines,
       COALESCE(SUM(COALESCE(it.cost, 0) * ii.qty), 0) AS cost_total,
       COALESCE(SUM((ii.unit_price - COALESCE(it.cost, 0)) * ii.qty), 0) AS profit_total
     FROM invoice_items ii
     JOIN invoices inv ON inv.uuid = ii.invoice_uuid
     LEFT JOIN items it ON it.uuid = ii.item_uuid
     WHERE ii.deleted_at IS NULL
       AND inv.deleted_at IS NULL
       AND inv.created_at >= ?
       AND inv.created_at <= ?`,
    [fromISO, toISO]
  );

  return {
    revenue_lines: Number(row?.revenue_lines ?? 0),
    cost_total: Number(row?.cost_total ?? 0),
    profit_total: Number(row?.profit_total ?? 0),
  };
}

/**
 * PRO: Top products by qty sold in range
 */
export function reportTopProducts({ fromISO, toISO, limit = 10 } = {}) {
  return db.getAllSync(
    `SELECT
       ii.item_uuid,
       ii.item_name,
       COALESCE(SUM(ii.qty), 0) AS qty_sold,
       COALESCE(SUM(ii.line_total), 0) AS revenue
     FROM invoice_items ii
     JOIN invoices inv ON inv.uuid = ii.invoice_uuid
     WHERE ii.deleted_at IS NULL
       AND inv.deleted_at IS NULL
       AND inv.created_at >= ?
       AND inv.created_at <= ?
     GROUP BY ii.item_uuid, ii.item_name
     ORDER BY qty_sold DESC
     LIMIT ?`,
    [fromISO, toISO, limit]
  );
}

/**
 * ✅ PRO: أكثر المنتجات ربحاً
 * profit = SUM( (unit_price - cost) * qty )
 */
export function reportTopProfitProducts({ fromISO, toISO, limit = 10 } = {}) {
  return db.getAllSync(
    `SELECT
       ii.item_uuid,
       ii.item_name,
       COALESCE(SUM(ii.qty), 0) AS qty_sold,
       COALESCE(SUM(ii.unit_price * ii.qty), 0) AS revenue,
       COALESCE(SUM(COALESCE(it.cost, 0) * ii.qty), 0) AS cost_total,
       COALESCE(SUM((ii.unit_price - COALESCE(it.cost, 0)) * ii.qty), 0) AS profit
     FROM invoice_items ii
     JOIN invoices inv ON inv.uuid = ii.invoice_uuid
     LEFT JOIN items it ON it.uuid = ii.item_uuid
     WHERE ii.deleted_at IS NULL
       AND inv.deleted_at IS NULL
       AND inv.created_at >= ?
       AND inv.created_at <= ?
     GROUP BY ii.item_uuid, ii.item_name
     ORDER BY profit DESC
     LIMIT ?`,
    [fromISO, toISO, limit]
  );
}

/**
 * ✅ PRO: أفضل الزبائن
 * by total invoices + total paid + remaining + count
 * (نستبعد الفواتير بدون زبون)
 */
export function reportTopCustomers({ fromISO, toISO, limit = 10 } = {}) {
  return db.getAllSync(
    `SELECT
       customer_uuid,
       customer_name,
       COALESCE(COUNT(*), 0) AS invoices_count,
       COALESCE(SUM(total), 0) AS total_sales,
       COALESCE(SUM(paid_amount), 0) AS total_paid,
       COALESCE(SUM(total - paid_amount), 0) AS remaining
     FROM invoices
     WHERE deleted_at IS NULL
       AND customer_uuid IS NOT NULL
       AND TRIM(COALESCE(customer_uuid, '')) <> ''
       AND created_at >= ?
       AND created_at <= ?
     GROUP BY customer_uuid, customer_name
     ORDER BY total_sales DESC
     LIMIT ?`,
    [fromISO, toISO, limit]
  );
}
