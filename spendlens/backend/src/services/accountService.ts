import prisma from '../db/prisma';
import { createAppError } from '../middleware/errorHandler';

export async function getAccounts(userId: string) {
  return prisma.account.findMany({
    where: { user_id: userId },
    orderBy: { linked_at: 'desc' },
  });
}

export async function createAccount(
  userId: string,
  data: {
    accountName: string;
    accountType: string;
    bankName?: string;
    currency?: string;
    balance?: number;
    isPrimary?: boolean;
  }
) {
  // If this is primary, un-primary others
  if (data.isPrimary) {
    await prisma.account.updateMany({
      where: { user_id: userId, is_primary: true },
      data: { is_primary: false },
    });
  }

  return prisma.account.create({
    data: {
      user_id: userId,
      account_name: data.accountName,
      account_type: data.accountType,
      bank_name: data.bankName || null,
      currency: data.currency || 'INR',
      balance: data.balance || 0,
      is_primary: data.isPrimary || false,
    },
  });
}

export async function updateAccount(
  userId: string,
  accountId: string,
  data: Partial<{
    accountName: string;
    accountType: string;
    bankName: string;
    currency: string;
    isPrimary: boolean;
  }>
) {
  const account = await prisma.account.findFirst({
    where: { account_id: accountId, user_id: userId },
  });

  if (!account) {
    throw createAppError('Account not found', 404);
  }

  if (data.isPrimary) {
    await prisma.account.updateMany({
      where: { user_id: userId, is_primary: true },
      data: { is_primary: false },
    });
  }

  return prisma.account.update({
    where: { account_id: accountId },
    data: {
      ...(data.accountName && { account_name: data.accountName }),
      ...(data.accountType && { account_type: data.accountType }),
      ...(data.bankName !== undefined && { bank_name: data.bankName }),
      ...(data.currency && { currency: data.currency }),
      ...(data.isPrimary !== undefined && { is_primary: data.isPrimary }),
    },
  });
}

export async function deleteAccount(userId: string, accountId: string) {
  const account = await prisma.account.findFirst({
    where: { account_id: accountId, user_id: userId },
  });

  if (!account) {
    throw createAppError('Account not found', 404);
  }

  return prisma.account.delete({ where: { account_id: accountId } });
}
