import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding default users...')

  // Upsert Husband
  const husband = await prisma.user.upsert({
    where: { id: 'user_husband' },
    update: {},
    create: {
      id: 'user_husband',
      name: 'Chồng',
      role: 'HUSBAND',
    },
  })

  // Upsert Wife
  await prisma.user.upsert({
    where: { id: 'user_wife' },
    update: {},
    create: {
      id: 'user_wife',
      name: 'Vợ',
      role: 'WIFE',
    },
  })

  console.log('Seeding default jars...')

  // Upsert Shared Jar (Quỹ Chung)
  const familyJar = await prisma.jar.upsert({
    where: { id: 'jar_family' },
    update: {},
    create: {
      id: 'jar_family',
      name: 'Quỹ Chung',
      type: 'SHARED',
    },
  })

  // Thêm các hũ chi tiêu phân bổ
  const eduJar = await prisma.jar.upsert({
    where: { id: 'jar_education' }, update: {},
    create: { id: 'jar_education', name: 'Tiền học con', type: 'SHARED' }
  })

  const foodJar = await prisma.jar.upsert({
    where: { id: 'jar_food_living' }, update: {},
    create: { id: 'jar_food_living', name: 'Tiền chợ & Sinh hoạt', type: 'SHARED' }
  })

  await prisma.jar.upsert({
    where: { id: 'jar_saving' }, update: {},
    create: { id: 'jar_saving', name: 'Tiết kiệm', type: 'SHARED' }
  })

  console.log('Seeding default categories...')
  const cFood = await prisma.category.upsert({
    where: { id: 'cat_food' }, update: {},
    create: { id: 'cat_food', name: 'Ăn uống', icon: '🍔', type: 'EXPENSE' }
  })
  const cSalary = await prisma.category.upsert({
    where: { id: 'cat_salary' }, update: {},
    create: { id: 'cat_salary', name: 'Lương', icon: '💰', type: 'INCOME' }
  })
  const cEdu = await prisma.category.upsert({
    where: { id: 'cat_education' }, update: {},
    create: { id: 'cat_education', name: 'Giáo dục', icon: '📚', type: 'EXPENSE' }
  })

  console.log('Seeding default transactions...')
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const transactions = [
    {
      // Thu nhập từ lương vào quỹ chung
      amount: 45000000,
      type: 'INCOME',
      date: new Date(now.getFullYear(), now.getMonth(), 5),
      month: currentMonth,
      note: 'Lương Ba Kiz t2',
      fromJarId: familyJar.id, // Với INCOME thì fromJarId chính là Quỹ Chung nhận tiền
      categoryId: cSalary.id,
    },
    {
      // Phân bổ từ Quỹ Chung vào Hũ Tiền học
      amount: 10000000,
      type: 'ALLOCATION',
      date: new Date(now.getFullYear(), now.getMonth(), 5, 8, 0),
      month: currentMonth,
      note: 'Phân bổ tiền học',
      fromJarId: familyJar.id,
      toJarId: eduJar.id,
    },
    {
      // Phân bổ từ Quỹ Chung vào Hũ Tiền chợ
      amount: 15000000,
      type: 'ALLOCATION',
      date: new Date(now.getFullYear(), now.getMonth(), 5, 8, 5),
      month: currentMonth,
      note: 'Phân bổ sinh hoạt',
      fromJarId: familyJar.id,
      toJarId: foodJar.id,
    },
    {
      // Chi tiêu từ hũ Tiền chợ
      amount: 500000,
      type: 'EXPENSE',
      date: new Date(now.getFullYear(), now.getMonth(), 10),
      month: currentMonth,
      note: 'Đi siêu thị',
      fromJarId: foodJar.id,
      categoryId: cFood.id,
    },
    {
      // Chi tiêu từ hũ Tiền học
      amount: 5000000,
      type: 'EXPENSE',
      date: new Date(now.getFullYear(), now.getMonth(), 12),
      month: currentMonth,
      note: 'Đóng học phí tiếng Anh',
      fromJarId: eduJar.id,
      categoryId: cEdu.id,
    }
  ]

  for (const t of transactions) {
    await prisma.transaction.create({
      data: {
        ...t,
        createdById: husband.id,
      }
    })
  }

  console.log('Seeding completed!')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
