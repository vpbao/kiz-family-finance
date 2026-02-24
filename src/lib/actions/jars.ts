"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function getJars(userRole: "HUSBAND" | "WIFE") {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole }
    });

    if (!user) throw new Error("User not found");

    const jars = await prisma.jar.findMany({
      where: {
        OR: [
          { type: 'SHARED' },
          { ownerId: user.id }
        ]
      }
    });

    return { success: true, data: jars };
  } catch (error) {
    console.error("Failed to fetch jars:", error);
    return { success: false, error: "Failed to fetch jars" };
  }
}

export async function getJarsWithBalance(userRole: "HUSBAND" | "WIFE", month: string) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole }
    });

    if (!user) throw new Error("User not found");

    const jars = await prisma.jar.findMany({
      where: {
        OR: [{ type: 'SHARED' }, { ownerId: user.id }]
      }
    });

    // Calculate balances for each jar IN THE GIVEN MONTH
    const jarsWithBalance = await Promise.all(
      jars.map(async (jar) => {
        // Income adds to the jar (usually the Shared/Family jar)
        const incomeToThisJar = await prisma.transaction.aggregate({
          _sum: { amount: true },
          where: { fromJarId: jar.id, type: "INCOME", month }
        });

        // Allocation received from other jars
        const allocationToThisJar = await prisma.transaction.aggregate({
          _sum: { amount: true },
          where: { toJarId: jar.id, type: "ALLOCATION", month }
        });

        // Expenses paid from this jar
        const expenseFromThisJar = await prisma.transaction.aggregate({
          _sum: { amount: true },
          where: { fromJarId: jar.id, type: "EXPENSE", month }
        });

        // Allocation sent from this jar to other jars
        const allocationFromThisJar = await prisma.transaction.aggregate({
          _sum: { amount: true },
          where: { fromJarId: jar.id, type: "ALLOCATION", month }
        });

        const inAmount = (incomeToThisJar._sum?.amount || 0) + (allocationToThisJar._sum?.amount || 0);
        const outAmount = (expenseFromThisJar._sum?.amount || 0) + (allocationFromThisJar._sum?.amount || 0);

        return {
          ...jar,
          balance: inAmount - outAmount,
          // We can also return exactly how much was allocated vs spent for progress bars
          allocated: allocationToThisJar._sum?.amount || 0,
          spent: expenseFromThisJar._sum?.amount || 0,
        };
      })
    );

    return { success: true, data: jarsWithBalance };
  } catch (error) {
    console.error("Failed to fetch jars with balance:", error);
    return { success: false, error: "Failed to fetch jars with balance" };
  }
}

export async function createJar(
  data: { name: string; type: "SHARED" | "PRIVATE" },
  userRole: "HUSBAND" | "WIFE"
) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole }
    });

    if (!user) throw new Error("User not found");

    const jar = await prisma.jar.create({
      data: {
        name: data.name,
        type: data.type,
        ownerId: data.type === "PRIVATE" ? user.id : null,
      }
    });

    return { success: true, data: jar };
  } catch (error) {
    console.error("Failed to create jar:", error);
    return { success: false, error: "Failed to create jar" };
  }
}

export async function updateJar(
  id: string,
  data: { name: string; type: "SHARED" | "PRIVATE" },
  userRole: "HUSBAND" | "WIFE"
) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole }
    });

    if (!user) throw new Error("User not found");

    const existingJar = await prisma.jar.findUnique({ where: { id } });
    if (!existingJar) throw new Error("Jar not found");

    // Check permission - can only edit if shared or owner
    if (existingJar.type === "PRIVATE" && existingJar.ownerId !== user.id) {
       throw new Error("Unauthorized");
    }

    const jar = await prisma.jar.update({
      where: { id },
      data: {
        name: data.name,
        type: data.type,
        ownerId: data.type === "PRIVATE" ? user.id : null,
      }
    });

    return { success: true, data: jar };
  } catch (error) {
    console.error("Failed to update jar:", error);
    return { success: false, error: "Failed to update jar" };
  }
}

export async function deleteJar(id: string, userRole: "HUSBAND" | "WIFE") {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole }
    });

    if (!user) throw new Error("User not found");

    const existingJar = await prisma.jar.findUnique({ where: { id } });
    if (!existingJar) throw new Error("Jar not found");

    if (existingJar.type === "PRIVATE" && existingJar.ownerId !== user.id) {
       throw new Error("Unauthorized");
    }

    // Delete all transactions involving this jar so we can safely delete the jar
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromJarId: id },
          { toJarId: id }
        ]
      }
    });

    await prisma.jar.delete({
      where: { id }
    });

    // Revalidate paths so UI updates globally
    revalidatePath("/jars");
    revalidatePath("/reports");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete jar:", error);
    return { success: false, error: "Failed to delete jar" };
  }
}
