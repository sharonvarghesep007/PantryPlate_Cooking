import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';

export const DIETARY_TAG_VALUES = [
  'vegan',
  'vegetarian',
  'gluten-free',
  'dairy-free',
  'nut-free',
  'halal',
  'kosher',
] as const;

export const registerSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(40, 'Display name must be 40 characters or fewer.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

export const preferencesSchema = z.object({
  savedDietaryTags: z.array(z.enum(DIETARY_TAG_VALUES)).max(7),
});

export const createPostSchema = z.object({
  postType: z.enum(['tip', 'rescue', 'remix', 'question']),
  title: z
    .string()
    .trim()
    .min(5, 'Title should be at least 5 characters.')
    .max(120, 'Title should be 120 characters or fewer.'),
  body: z
    .string()
    .trim()
    .min(10, 'Please share at least a short sentence (10+ characters).')
    .max(1500, 'Post is too long (max 1,500 characters).'),
  rescuedIngredient: z.string().trim().max(40).optional().default(''),
  // Honeypot spam trap — real users leave this hidden field blank
  website: z.string().max(0, 'Spam detected.').optional().default(''),
});

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, 'Comment cannot be empty.')
    .max(600, 'Comment must be 600 characters or fewer.'),
  website: z.string().max(0, 'Spam detected.').optional().default(''),
});

export const reportPostSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Please tell us briefly why you are reporting this post.')
    .max(300),
});

export const moderationDecisionSchema = z.object({
  action: z.enum(['dismiss', 'hide']),
});

/**
 * Strips angle brackets so user text stays safe plain copy everywhere.
 */
export function sanitizePlainText(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}

const rateBuckets = new Map<string, number[]>();

/**
 * Simple sliding-window rate limiter to protect auth and community endpoints from spam.
 */
export function rateLimit({
  keyPrefix,
  maxRequests,
  windowMs,
}: {
  keyPrefix: string;
  maxRequests: number;
  windowMs: number;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${keyPrefix}:${req.ip || 'local'}`;
    const now = Date.now();
    const history = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (history.length >= maxRequests) {
      res.status(429).json({
        error: 'You are doing that too quickly. Please wait a minute and try again.',
      });
      return;
    }
    history.push(now);
    rateBuckets.set(key, history);
    next();
  };
}
