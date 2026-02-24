"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

// Get all budgets for a specific month, returns map of jarId -> amount
export async function getJarBudgets(month: string) {
  try {
    const budgets = await prisma.jarBudget.findMany({
      where: { month },
    });
    // Return as a map: { [jarId]: amount }
    const map: Record<string, number> = {};
    for (const b of budgets) {
      map[b.jarId] = b.amount;
    }
    return { success: true, data: map };
  } catch (error) {
    console.error("Failed to fetch budgets:", error);
    return { success: false, error: "Failed to fetch budgets" };
  }
}

// Upsert budget for a jar in a specific month
export async function setJarBudget(jarId: string, month: string, amount: number) {
  try {
    await prisma.jarBudget.upsert({
      where: { jarId_month: { jarId, month } },
      update: { amount },
      create: { jarId, month, amount },
    });
    revalidatePath("/jars");
    return { success: true };
  } catch (error) {
    console.error("Failed to set budget:", error);
    return { success: false, error: "Failed to set budget" };
  }
}

// Delete budget for a jar in a specific month
export async function deleteJarBudget(jarId: string, month: string) {
  try {
    await prisma.jarBudget.deleteMany({ where: { jarId, month } });
    revalidatePath("/jars");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete budget:", error);
    return { success: false, error: "Failed to delete budget" };
  }
}
