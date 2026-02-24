"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export type CreateTransactionInput = {
  amount: number;
  month: string; // "YYYY-MM"
  type: "INCOME" | "ALLOCATION" | "EXPENSE";
  fromJarId?: string;
  toJarId?: string;
  categoryId?: string;
  note?: string;
  date: Date;
};

export async function createTransaction(
  userRole: "HUSBAND" | "WIFE",
  data: CreateTransactionInput
) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole },
    });

    if (!user) throw new Error("User not found");

    const transaction = await prisma.transaction.create({
      data: {
        amount: data.amount,
        month: data.month,
        type: data.type,
        date: data.date,
        note: data.note,
        fromJarId: data.fromJarId || null,
        toJarId: data.toJarId || null,
        categoryId: data.categoryId || null,
        createdById: user.id,
      },
    });

    revalidatePath("/");
    revalidatePath("/jars");
    revalidatePath("/reports");

    return { success: true, data: transaction };
  } catch (error) {
    console.error("Failed to create transaction:", error);
    return { success: false, error: "Failed to create transaction" };
  }
}

export async function getRecentTransactions(userRole: "HUSBAND" | "WIFE", month: string, limit = 10) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole },
    });

    if (!user) throw new Error("User not found");

    const accessibleJars = await prisma.jar.findMany({
      where: {
        OR: [{ type: "SHARED" }, { ownerId: user.id }],
      },
      select: { id: true }
    });

    const jarIds = accessibleJars.map(j => j.id);

    const transactions = await prisma.transaction.findMany({
      where: {
        month: month,
        OR: [
          { fromJarId: { in: jarIds } },
          { toJarId: { in: jarIds } },
          { createdById: user.id }
        ]
      },
      orderBy: { date: "desc" },
      take: limit,
      include: {
        fromJar: true,
        toJar: true,
        category: true,
        createdBy: true,
      }
    });

    return { success: true, data: transactions };
  } catch (error) {
    console.error("Failed to fetch recent transactions:", error);
    return { success: false, error: "Failed to fetch transactions" };
  }
}

export async function getAllTransactions(userRole: "HUSBAND" | "WIFE", month?: string) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole },
    });

    if (!user) throw new Error("User not found");

    const accessibleJars = await prisma.jar.findMany({
      where: {
        OR: [{ type: "SHARED" }, { ownerId: user.id }],
      },
      select: { id: true },
    });

    const jarIds = accessibleJars.map((j) => j.id);

    const whereClause: any = {
      OR: [
        { fromJarId: { in: jarIds } },
        { toJarId: { in: jarIds } }
      ]
    };

    if (month) {
      whereClause.month = month;
    }

    const transactions = await prisma.transaction.findMany({
      where: whereClause,
      include: {
        category: true,
        fromJar: true,
        toJar: true,
      },
      orderBy: {
        date: "desc",
      },
    });

    return { success: true, data: transactions };
  } catch (error) {
    console.error("Failed to fetch all transactions:", error);
    return { success: false, error: "Failed to fetch transactions" };
  }
}

export async function deleteTransaction(id: string, userRole: "HUSBAND" | "WIFE") {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole },
    });

    if (!user) throw new Error("User not found");

    await prisma.transaction.delete({
      where: { id }
    });

    revalidatePath("/");
    revalidatePath("/jars");
    revalidatePath("/reports");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete transaction:", error);
    return { success: false, error: "Failed to delete transaction" };
  }
}

export async function updateTransaction(
  id: string,
  userRole: "HUSBAND" | "WIFE",
  data: CreateTransactionInput
) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole },
    });

    if (!user) throw new Error("User not found");

    const transaction = await prisma.transaction.update({
      where: { id },
      data: {
        amount: data.amount,
        month: data.month,
        type: data.type,
        date: data.date,
        note: data.note,
        fromJarId: data.fromJarId || null,
        toJarId: data.toJarId || null,
        categoryId: data.categoryId || null,
      },
    });

    revalidatePath("/");
    revalidatePath("/jars");
    revalidatePath("/reports");

    return { success: true, data: transaction };
  } catch (error) {
    console.error("Failed to update transaction:", error);
    return { success: false, error: "Failed to update transaction" };
  }
}
