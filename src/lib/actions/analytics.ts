"use server";

import { prisma } from "@/lib/db";

export async function getDashboardStats(userRole: "HUSBAND" | "WIFE", month: string) {
  try {
    const user = await prisma.user.findFirst({
      where: { role: userRole }
    });

    if (!user) throw new Error("User not found");

    const accessibleJars = await prisma.jar.findMany({
      where: {
        OR: [{ type: "SHARED" }, { ownerId: user.id }]
      }
    });

    const jarIds = accessibleJars.map(j => j.id);

    // 1. Tổng Thu (INCOME) trong tháng
    const incomeTransactions = await prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: "INCOME", month, OR: [{ fromJarId: { in: jarIds } }, { toJarId: { in: jarIds } }] }
    });

    // 2. Tổng Chi (EXPENSE) trong tháng
    const expenseTransactions = await prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: "EXPENSE", month, OR: [{ fromJarId: { in: jarIds } }, { toJarId: { in: jarIds } }] }
    });

    // 3. Cơ cấu chi tiêu theo Danh mục (EXPENSE)
    const expensesByCategory = await prisma.transaction.groupBy({
      by: ["categoryId"],
      _sum: { amount: true },
      where: { type: "EXPENSE", month, fromJarId: { in: jarIds } },
    });

    const categoryIds = expensesByCategory.map(e => e.categoryId).filter(Boolean) as string[];
    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } }
    });

    const spendingByCategory = expensesByCategory.map(e => {
      const cat = categories.find(c => c.id === e.categoryId);
      return {
        name: cat?.name || "Khác",
        value: e._sum.amount || 0
      };
    }).sort((a, b) => b.value - a.value);

    return {
      success: true,
      data: {
        totalIncome: incomeTransactions._sum?.amount || 0,
        totalExpense: expenseTransactions._sum?.amount || 0,
        spendingByCategory
      }
    };
  } catch (error) {
    console.error("Failed to fetch dashboard stats:", error);
    return { success: false, error: "Failed to fetch dashboard stats" };
  }
}

// Returns income/expense per month for a range of months (used by Trend Chart)
export async function getMonthlyTrendData(userRole: "HUSBAND" | "WIFE", months: string[]) {
  try {
    const user = await prisma.user.findFirst({ where: { role: userRole } });
    if (!user) throw new Error("User not found");

    const accessibleJars = await prisma.jar.findMany({
      where: { OR: [{ type: "SHARED" }, { ownerId: user.id }] },
      select: { id: true }
    });
    const jarIds = accessibleJars.map(j => j.id);

    const results = await Promise.all(
      months.map(async (month) => {
        const [inc, exp] = await Promise.all([
          prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { type: "INCOME", month, OR: [{ fromJarId: { in: jarIds } }, { toJarId: { in: jarIds } }] }
          }),
          prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { type: "EXPENSE", month, fromJarId: { in: jarIds } }
          }),
        ]);
        const [year, mon] = month.split("-");
        return {
          month: `T${parseInt(mon)}/${year}`,
          income: inc._sum?.amount || 0,
          expense: exp._sum?.amount || 0,
        };
      })
    );

    return { success: true, data: results };
  } catch (error) {
    console.error("Failed to fetch trend data:", error);
    return { success: false, error: "Failed to fetch trend data" };
  }
}
