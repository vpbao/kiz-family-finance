"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function getCategories() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
    return { success: true, data: categories };
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return { success: false, error: "Failed to fetch categories" };
  }
}

export async function createCategory(data: {
  name: string;
  icon: string;
  type: "INCOME" | "EXPENSE";
}) {
  try {
    const category = await prisma.category.create({ data });
    revalidatePath("/settings");
    revalidatePath("/reports");
    return { success: true, data: category };
  } catch (error) {
    console.error("Failed to create category:", error);
    return { success: false, error: "Failed to create category" };
  }
}

export async function updateCategory(
  id: string,
  data: { name: string; icon: string; type: "INCOME" | "EXPENSE" }
) {
  try {
    const category = await prisma.category.update({ where: { id }, data });
    revalidatePath("/settings");
    return { success: true, data: category };
  } catch (error) {
    console.error("Failed to update category:", error);
    return { success: false, error: "Failed to update category" };
  }
}

export async function deleteCategory(id: string) {
  try {
    // Unlink transactions before deleting
    await prisma.transaction.updateMany({
      where: { categoryId: id },
      data: { categoryId: null },
    });
    await prisma.category.delete({ where: { id } });
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete category:", error);
    return { success: false, error: "Failed to delete category" };
  }
}

export async function closeMonth(
  userRole: "HUSBAND" | "WIFE",
  month: string
) {
  try {
    const user = await prisma.user.findFirst({ where: { role: userRole } });
    if (!user) throw new Error("User not found");

    // Find the savings jar
    const savingsJar = await prisma.jar.findFirst({
      where: { name: { contains: "Tiết kiệm" }, type: "SHARED" },
    });
    if (!savingsJar) throw new Error("Không tìm thấy Hũ Tiết kiệm");

    // Get all jars accessible by this user (excluding savings jar itself)
    const jars = await prisma.jar.findMany({
      where: {
        OR: [{ type: "SHARED" }, { ownerId: user.id }],
        NOT: { id: savingsJar.id },
      },
    });

    // Calculate balance for each jar in this month
    let totalCarryOver = 0;
    const carryOvers: { jarName: string; amount: number }[] = [];

    for (const jar of jars) {
      const incomeAgg = await prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { fromJarId: jar.id, type: "INCOME", month },
      });
      const allocAgg = await prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { toJarId: jar.id, type: "ALLOCATION", month },
      });
      const expenseAgg = await prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { fromJarId: jar.id, type: "EXPENSE", month },
      });
      const allocSentAgg = await prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { fromJarId: jar.id, type: "ALLOCATION", month },
      });

      const balance =
        (incomeAgg._sum?.amount || 0) +
        (allocAgg._sum?.amount || 0) -
        (expenseAgg._sum?.amount || 0) -
        (allocSentAgg._sum?.amount || 0);

      if (balance > 0) {
        totalCarryOver += balance;
        carryOvers.push({ jarName: jar.name, amount: balance });
      }
    }

    // Create a single ALLOCATION transaction into savings jar for the total carryover
    if (totalCarryOver > 0) {
      // Find or use the family jar as source
      const familyJar = await prisma.jar.findFirst({
        where: { name: { contains: "Quỹ Chung" }, type: "SHARED" },
      });

      // Get the next month
      const [year, mon] = month.split("-").map(Number);
      const nextMonthDate = new Date(year, mon, 1);
      const nextMonth = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, "0")}`;

      await prisma.transaction.create({
        data: {
          amount: totalCarryOver,
          type: "ALLOCATION",
          month: nextMonth,
          date: nextMonthDate,
          fromJarId: familyJar?.id || savingsJar.id,
          toJarId: savingsJar.id,
          note: `Chuyển dư tháng ${month} vào Tiết kiệm`,
          createdById: user.id,
        },
      });
    }

    revalidatePath("/");
    revalidatePath("/jars");
    revalidatePath("/reports");

    return { success: true, data: { totalCarryOver, carryOvers } };
  } catch (error) {
    console.error("Failed to close month:", error);
    return { success: false, error: String(error) };
  }
}
