import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://spendlens:spendlens_secret@localhost:5432/spendlens',
});

async function seed() {
  console.log('🌱 Seeding database...');

  // Create 2 demo users
  const hash = await bcrypt.hash('password123', 12);

  const user1 = await prisma.user.upsert({
    where: { email: 'demo@spendlens.app' },
    update: {},
    create: { email: 'demo@spendlens.app', full_name: 'Arjun Mehta', password_hash: hash, phone: '+919876543210' },
  });

  const user2 = await prisma.user.upsert({
    where: { email: 'priya@spendlens.app' },
    update: {},
    create: { email: 'priya@spendlens.app', full_name: 'Priya Sharma', password_hash: hash },
  });

  // Create accounts for user1
  const acc1 = await prisma.account.create({
    data: { user_id: user1.user_id, account_name: 'HDFC Savings', account_type: 'savings', bank_name: 'HDFC Bank', balance: 125000, is_primary: true },
  });
  const acc2 = await prisma.account.create({
    data: { user_id: user1.user_id, account_name: 'ICICI Credit', account_type: 'credit', bank_name: 'ICICI Bank', balance: -15000 },
  });
  const acc3 = await prisma.account.create({
    data: { user_id: user2.user_id, account_name: 'SBI Savings', account_type: 'savings', bank_name: 'SBI', balance: 85000, is_primary: true },
  });

  // Get category IDs
  const categories = await prisma.category.findMany({ where: { parent_category_id: null } });
  const catMap: Record<string, string> = {};
  for (const c of categories) catMap[c.name] = c.category_id;

  // Create merchants
  const merchants = [
    { merchant_name: 'Swiggy', city: 'Bangalore', mcc_code: '5812' },
    { merchant_name: 'Zomato', city: 'Bangalore', mcc_code: '5812' },
    { merchant_name: 'Amazon India', city: 'Hyderabad', mcc_code: '5411' },
    { merchant_name: 'Flipkart', city: 'Bangalore', mcc_code: '5411' },
    { merchant_name: 'Uber India', city: 'Bangalore', mcc_code: '4121' },
    { merchant_name: 'Ola Cabs', city: 'Mumbai', mcc_code: '4121' },
    { merchant_name: 'Netflix India', city: 'Mumbai', mcc_code: '4899' },
    { merchant_name: 'Spotify', city: 'Stockholm', country: 'SE', mcc_code: '4899' },
    { merchant_name: 'BigBasket', city: 'Bangalore', mcc_code: '5411' },
    { merchant_name: 'DMart', city: 'Mumbai', mcc_code: '5411' },
    { merchant_name: 'Reliance Fresh', city: 'Mumbai', mcc_code: '5411' },
    { merchant_name: 'BookMyShow', city: 'Mumbai', mcc_code: '7832' },
    { merchant_name: 'BESCOM', city: 'Bangalore', mcc_code: '4900' },
    { merchant_name: 'Jio', city: 'Mumbai', mcc_code: '4812' },
    { merchant_name: 'Airtel', city: 'Delhi', mcc_code: '4812' },
  ];

  const createdMerchants: any[] = [];
  for (const m of merchants) {
    const created = await prisma.merchant.create({ data: m });
    createdMerchants.push(created);
  }
  const mMap: Record<string, string> = {};
  for (const m of createdMerchants) mMap[m.merchant_name] = m.merchant_id;

  // Generate transactions for 2025 (Jan–Apr)
  const txnTemplates = [
    { merchant: 'Swiggy', cat: 'Food & Dining', minAmt: 150, maxAmt: 800, type: 'debit', freq: 8 },
    { merchant: 'Zomato', cat: 'Food & Dining', minAmt: 200, maxAmt: 900, type: 'debit', freq: 6 },
    { merchant: 'Amazon India', cat: 'Shopping', minAmt: 500, maxAmt: 5000, type: 'debit', freq: 3 },
    { merchant: 'Flipkart', cat: 'Shopping', minAmt: 300, maxAmt: 3000, type: 'debit', freq: 2 },
    { merchant: 'Uber India', cat: 'Transport', minAmt: 100, maxAmt: 500, type: 'debit', freq: 10 },
    { merchant: 'Ola Cabs', cat: 'Transport', minAmt: 80, maxAmt: 400, type: 'debit', freq: 5 },
    { merchant: 'Netflix India', cat: 'Entertainment', minAmt: 649, maxAmt: 649, type: 'debit', freq: 1 },
    { merchant: 'Spotify', cat: 'Entertainment', minAmt: 119, maxAmt: 119, type: 'debit', freq: 1 },
    { merchant: 'BigBasket', cat: 'Groceries', minAmt: 800, maxAmt: 3000, type: 'debit', freq: 4 },
    { merchant: 'DMart', cat: 'Groceries', minAmt: 1500, maxAmt: 4000, type: 'debit', freq: 2 },
    { merchant: 'BESCOM', cat: 'Bills & Utilities', minAmt: 800, maxAmt: 2500, type: 'debit', freq: 1 },
    { merchant: 'Jio', cat: 'Bills & Utilities', minAmt: 239, maxAmt: 239, type: 'debit', freq: 1 },
    { merchant: 'BookMyShow', cat: 'Entertainment', minAmt: 300, maxAmt: 1200, type: 'debit', freq: 2 },
  ];

  const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  for (let month = 1; month <= 4; month++) {
    // Salary credit
    const salaryDay = rand(1, 5);
    const salaryDate = `2025-${String(month).padStart(2, '0')}-${String(salaryDay).padStart(2, '0')}`;
    await pool.query(
      `INSERT INTO transactions (account_id, category_id, amount, type, transaction_date, description)
       VALUES ($1, $2, $3, 'credit', $4::date, $5)`,
      [acc1.account_id, catMap['Salary'], 85000, salaryDate, 'Monthly Salary - TechCorp']
    );

    // Freelance income (occasional)
    if (month % 2 === 0) {
      const fDay = rand(10, 25);
      const fDate = `2025-${String(month).padStart(2, '0')}-${String(fDay).padStart(2, '0')}`;
      await pool.query(
        `INSERT INTO transactions (account_id, category_id, amount, type, transaction_date, description)
         VALUES ($1, $2, $3, 'credit', $4::date, $5)`,
        [acc1.account_id, catMap['Freelance'], rand(15000, 30000), fDate, 'Freelance project payment']
      );
    }

    // Expenses
    for (const tmpl of txnTemplates) {
      for (let i = 0; i < tmpl.freq; i++) {
        const day = rand(1, 28);
        const date = `2025-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const amount = rand(tmpl.minAmt, tmpl.maxAmt);
        await pool.query(
          `INSERT INTO transactions (account_id, merchant_id, category_id, amount, type, transaction_date, description)
           VALUES ($1, $2, $3, $4, $5, $6::date, $7)`,
          [acc1.account_id, mMap[tmpl.merchant], catMap[tmpl.cat], amount, tmpl.type, date, `${tmpl.merchant} purchase`]
        );
      }
    }

    // Rent (monthly)
    const rentDate = `2025-${String(month).padStart(2, '0')}-01`;
    await pool.query(
      `INSERT INTO transactions (account_id, category_id, amount, type, transaction_date, description)
       VALUES ($1, $2, $3, 'debit', $4::date, $5)`,
      [acc1.account_id, catMap['Rent'], 22000, rentDate, 'Monthly Rent']
    );
  }

  // Budgets for user1
  for (const catName of ['Food & Dining', 'Transport', 'Shopping', 'Entertainment', 'Groceries']) {
    if (catMap[catName]) {
      await prisma.budget.create({
        data: {
          user_id: user1.user_id,
          category_id: catMap[catName],
          limit_amount: catName === 'Food & Dining' ? 8000 : catName === 'Transport' ? 5000 : catName === 'Shopping' ? 10000 : catName === 'Groceries' ? 8000 : 3000,
          month: 4, year: 2025,
        },
      });
    }
  }

  // Tags
  const tag1 = await prisma.tag.create({ data: { user_id: user1.user_id, name: 'Essential', color_hex: '#10b981' } });
  const tag2 = await prisma.tag.create({ data: { user_id: user1.user_id, name: 'Impulse', color_hex: '#ef4444' } });
  const tag3 = await prisma.tag.create({ data: { user_id: user1.user_id, name: 'Recurring', color_hex: '#6366f1' } });

  console.log('✅ Seed complete!');
  console.log(`   Users: ${user1.email}, ${user2.email}`);
  console.log(`   Password: password123`);
  await prisma.$disconnect();
  await pool.end();
}

seed().catch((e) => { console.error(e); process.exit(1); });
