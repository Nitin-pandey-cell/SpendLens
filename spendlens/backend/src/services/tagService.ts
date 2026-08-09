import prisma from '../db/prisma';
import { createAppError } from '../middleware/errorHandler';

export async function getTags(userId: string) {
  return prisma.tag.findMany({ where: { user_id: userId }, orderBy: { name: 'asc' } });
}

export async function createTag(userId: string, name: string, colorHex?: string) {
  return prisma.tag.create({
    data: { user_id: userId, name, color_hex: colorHex || '#6366f1' },
  });
}

export async function addTagToTransaction(transactionId: string, tagId: string) {
  return prisma.transactionTag.create({
    data: { transaction_id: transactionId, tag_id: tagId },
  });
}

export async function removeTagFromTransaction(transactionId: string, tagId: string) {
  return prisma.transactionTag.delete({
    where: { transaction_id_tag_id: { transaction_id: transactionId, tag_id: tagId } },
  });
}

export async function deleteTag(userId: string, tagId: string) {
  const tag = await prisma.tag.findFirst({ where: { tag_id: tagId, user_id: userId } });
  if (!tag) throw createAppError('Tag not found', 404);
  return prisma.tag.delete({ where: { tag_id: tagId } });
}
