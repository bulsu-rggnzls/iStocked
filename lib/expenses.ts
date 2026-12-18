import { ensureDb, genId } from "@/lib/db";
import type { SQLiteBindValue } from "expo-sqlite";
import type { Expense, NewExpenseInput } from "@/types";

export async function fetchExpensesByDevice(deviceId: string) {
  const db = await ensureDb();
  return db.getAllAsync<Expense>(
    "SELECT * FROM expenses WHERE device_id = ? ORDER BY date DESC, created_at DESC",
    deviceId,
  );
}

export async function fetchAllExpenses() {
  const db = await ensureDb();
  return db.getAllAsync<Expense>(
    "SELECT * FROM expenses ORDER BY date DESC, created_at DESC",
  );
}

export async function fetchExpensesByDateRange(startDate: string, endDate: string) {
  const db = await ensureDb();
  return db.getAllAsync<Expense>(
    "SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC, created_at DESC",
    startDate,
    endDate,
  );
}

export async function fetchExpenseCategories(): Promise<string[]> {
  const db = await ensureDb();
  const rows = await db.getAllAsync<{ category: string }>(
    "SELECT DISTINCT category FROM expenses ORDER BY category",
  );
  return rows.map((r) => r.category);
}

export async function addExpense(input: NewExpenseInput): Promise<Expense> {
  const db = await ensureDb();
  const id = genId();
  const now = new Date().toISOString();
  const date = input.date ?? now.split("T")[0];
  let result: Expense | null = null;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "INSERT INTO expenses (id, device_id, category, amount, description, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      input.deviceId,
      input.category.trim(),
      input.amount,
      input.description?.trim() || null,
      date,
      now,
      now,
    );

    const row = await db.getFirstAsync<Expense>("SELECT * FROM expenses WHERE id = ?", id);
    if (!row) throw new Error("Failed to create expense");
    result = row;
  });
  
  return result!;
}

export async function updateExpense(id: string, data: Partial<NewExpenseInput>) {
  const db = await ensureDb();
  const sets: string[] = [];
  const params: SQLiteBindValue[] = [];

  const fields: Array<keyof NewExpenseInput> = ["deviceId", "category", "amount", "description", "date"];
  for (const field of fields) {
    const value = data[field];
    if (value !== undefined) {
      const column = field === "deviceId" ? "device_id" : field;
      sets.push(`${column} = ?`);
      params.push(value);
    }
  }

  if (sets.length > 0) {
    sets.push("updated_at = ?");
    params.push(new Date().toISOString());
    params.push(id);
    await db.runAsync(`UPDATE expenses SET ${sets.join(", ")} WHERE id = ?`, params);
  }

  const row = await db.getFirstAsync<Expense>("SELECT * FROM expenses WHERE id = ?", id);
  if (!row) throw new Error("Expense not found");
  return row;
}

export async function deleteExpense(id: string): Promise<void> {
  const db = await ensureDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM expenses WHERE id = ?", id);
  });
}

export async function getTotalExpensesForDevice(deviceId: string): Promise<number> {
  const db = await ensureDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    "SELECT SUM(amount) AS total FROM expenses WHERE device_id = ?",
    deviceId,
  );
  return Number(row?.total ?? 0);
}

export async function getTotalExpensesForPeriod(startDate: string, endDate: string): Promise<number> {
  const db = await ensureDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    "SELECT SUM(amount) AS total FROM expenses WHERE date >= ? AND date <= ?",
    startDate,
    endDate,
  );
  return Number(row?.total ?? 0);
}