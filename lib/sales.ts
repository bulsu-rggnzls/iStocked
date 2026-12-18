import { ensureDb } from "@/lib/db";
import type { Device, RecordSaleInput } from "@/types";

export async function recordSale(input: RecordSaleInput): Promise<Device> {
  const db = await ensureDb();
  
  // Use a transaction to ensure atomicity
  let result: Device | null = null;
  
  await db.withTransactionAsync(async () => {
    const device = await db.getFirstAsync<Device>(
      "SELECT * FROM devices WHERE id = ?",
      input.deviceId,
    );
    if (!device) throw new Error("Device not found");
    if (device.status === "sold") throw new Error("Device is already sold");

    await db.runAsync(
      "UPDATE devices SET status = 'sold', sold_price = ?, customer_name = ?, buyer_contact = ?, warranty_period = ?, date_sold = ?, updated_at = ? WHERE id = ?",
      input.soldPrice,
      input.customerName.trim() || null,
      input.buyerContact?.trim() || null,
      input.warrantyPeriod ?? "none",
      input.dateSold ?? new Date().toISOString(),
      new Date().toISOString(),
      input.deviceId,
    );

    const row = await db.getFirstAsync<Device>(
      "SELECT * FROM devices WHERE id = ?",
      input.deviceId,
    );
    if (!row) throw new Error("Failed to record sale");
    result = row;
  });
  
  return result!;
}

export async function getSalesHistory() {
  const db = await ensureDb();
  return db.getAllAsync<Device>(
    "SELECT * FROM devices WHERE status = 'sold' ORDER BY date_sold DESC, created_at DESC",
  );
}