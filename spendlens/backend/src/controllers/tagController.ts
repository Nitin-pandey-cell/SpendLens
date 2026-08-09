import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as tagService from '../services/tagService';

export async function getTags(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tags = await tagService.getTags(req.user!.userId);
    res.json(tags);
  } catch (err) { next(err); }
}

export async function createTag(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tag = await tagService.createTag(req.user!.userId, req.body.name, req.body.colorHex);
    res.status(201).json(tag);
  } catch (err) { next(err); }
}

export async function addTagToTransaction(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await tagService.addTagToTransaction(req.params.id, req.body.tagId);
    res.status(201).json(result);
  } catch (err) { next(err); }
}

export async function removeTagFromTransaction(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await tagService.removeTagFromTransaction(req.params.id, req.params.tagId);
    res.json({ message: 'Tag removed' });
  } catch (err) { next(err); }
}
