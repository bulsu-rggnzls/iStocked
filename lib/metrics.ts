import { ensureDb } from "@/lib/db";
import type { Device } from "@/types";

export interface Metrics {
  totalNetProfit: number;
  totalInvestment: number;
  totalRepairCost: number;
  totalExpenses: number;
  unitsAvailable: number;
  unitsSold: number;
  potentialProfit: number;
  recentSales: Device[];
}

export async function fetchMetrics(): Promise<Metrics> {
  const db = await ensureDb();
  const [recentSales, investmentRow, profitRow, repairRow, expensesRow, stockRow, soldRow, potentialRow] =
    await Promise.all([
      db.getAllAsync<Device>(
        "SELECT * FROM devices WHERE status = 'sold' ORDER BY date_sold DESC, created_at DESC LIMIT 15",
      ),
      db.getFirstAsync<{ c: number | null }>(
        "SELECT SUM(buy_price + repair_cost) AS c FROM devices WHERE status = 'in_stock'",
      ),
      db.getFirstAsync<{ c: number | null }>(
        "SELECT SUM(sold_price - buy_price - repair_cost) AS c FROM devices WHERE status = 'sold'",
      ),
      db.getFirstAsync<{ c: number | null }>(
        "SELECT SUM(repair_cost) AS c FROM devices",
      ),
      db.getFirstAsync<{ c: number | null }>(
        "SELECT SUM(amount) AS c FROM expenses",
      ),
      db.getFirstAsync<{ c: number }>(
        "SELECT COUNT(*) AS c FROM devices WHERE status = 'in_stock'",
      ),
      db.getFirstAsync<{ c: number }>(
        "SELECT COUNT(*) AS c FROM devices WHERE status = 'sold'",
      ),
      db.getFirstAsync<{ c: number | null }>(
        "SELECT SUM(list_price - buy_price - repair_cost) AS c FROM devices WHERE status = 'in_stock'",
      ),
    ]);

  const grossProfit = Number(profitRow?.c ?? 0);
  const totalExpenses = Number(expensesRow?.c ?? 0);

  return {
    totalNetProfit: grossProfit - totalExpenses,
    totalInvestment: Number(investmentRow?.c ?? 0),
    totalRepairCost: Number(repairRow?.c ?? 0),
    totalExpenses,
    unitsAvailable: stockRow?.c ?? 0,
    unitsSold: soldRow?.c ?? 0,
    potentialProfit: Number(potentialRow?.c ?? 0),
    recentSales,
  };
}
