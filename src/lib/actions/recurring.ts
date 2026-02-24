"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

type RecurringData = {
  name: string;
  amount: number;
  type: "INCOME" | "EXPENSE" | "ALLOCATION";
  fromJarId?: string;
  toJarId?: string;
  categoryId?: string;
  dayOfMonth: number;
};

export async function getRecurringTransactions(userRole: "HUSBAND" | "WIFE") {
  try {
    const user = await prisma.user.findFirst({ where: { role: userRole } });
    if (!user) throw new Error("User not found");

    const items = await prisma.recurringTransaction.findMany({
      where: { createdById: user.id },
      include: {
        fromJar: { select: { id: true, name: true } },
        toJar: { select: { id: true, name: true } },
      },
      orderBy: { name: "asc" },
    });
    return { success: true, data: items };
  } catch (error) {
    console.error("Failed to fetch recurring:", error);
    return { success: false, error: "Failed to fetch recurring transactions" };
  }
}

export async function createRecurring(userRole: "HUSBAND" | "WIFE", data: RecurringData) {
  try {
    const user = await prisma.user.findFirst({ where: { role: userRole } });
    if (!user) throw new Error("User not found");

    const item = await prisma.recurringTransaction.create({
      data: { ...data, createdById: user.id },
    });
    revalidatePath("/settings");
    return { success: true, data: item };
  } catch (error) {
    console.error("Failed to create recurring:", error);
    return { success: false, error: "Failed to create recurring" };
  }
}

export async function updateRecurring(
  id: string,
  data: Partial<RecurringData & { isActive: boolean }>
) {
  try {
    const item = await prisma.recurringTransaction.update({ where: { id }, data });
    revalidatePath("/settings");
    return { success: true, data: item };
  } catch (error) {
    console.error("Failed to update recurring:", error);
    return { success: false, error: "Failed to update recurring" };
  }
}

export async function deleteRecurring(id: string) {
  try {
    await prisma.recurringTransaction.delete({ where: { id } });
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete recurring:", error);
    return { success: false, error: "Failed to delete recurring" };
  }
}

// Apply all active recurring transactions for a given month
export async function applyRecurring(userRole: "HUSBAND" | "WIFE", month: string) {
  try {
    const user = await prisma.user.findFirst({ where: { role: userRole } });
    if (!user) throw new Error("User not found");

    const templates = await prisma.recurringTransaction.findMany({
      where: { createdById: user.id, isActive: true },
    });

    if (templates.length === 0) {
      return { success: true, data: { created: 0 } };
    }

    const [year, mon] = month.split("-").map(Number);
    let created = 0;

    for (const t of templates) {
      const day = Math.min(t.dayOfMonth, new Date(year, mon, 0).getDate()); // clamp to last day of month
      await prisma.transaction.create({
        data: {
          amount: t.amount,
          type: t.type,
          month,
          date: new Date(year, mon - 1, day),
          fromJarId: t.fromJarId,
          toJarId: t.toJarId,
          categoryId: t.categoryId,
          note: `[Định kỳ] ${t.name}`,
          createdById: user.id,
        },
      });
      created++;
    }

    revalidatePath("/");
    revalidatePath("/jars");
    revalidatePath("/reports");

    return { success: true, data: { created } };
  } catch (error) {
    console.error("Failed to apply recurring:", error);
    return { success: false, error: String(error) };
  }
}
