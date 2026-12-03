import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db';
import {
  createSession,
  hashPassword,
  requireAuth,
  SESSION_COOKIE,
  verifyPassword,
  type AuthedRequest,
} from '../auth';
import {
  loginSchema,
  preferencesSchema,
  rateLimit,
  registerSchema,
  sanitizePlainText,
} from '../validation';
import type { CommunityPost, DietaryTag, PostType } from '../../src/types';

export const authRouter = Router();

const authLimiter = rateLimit({
  keyPrefix: 'auth',
  maxRequests: 25,
  windowMs: 15 * 60 * 1000,
});

authRouter.get('/auth/me', (req: AuthedRequest, res) => {
  res.json({ user: req.user ?? null });
});

authRouter.post('/auth/register', authLimiter, (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const displayName = sanitizePlainText(parsed.data.displayName);
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(email) as { id: string } | undefined;

  if (existing) {
    res.status(409).json({ error: 'An account with that email already exists.' });
    return;
  }

  const userId = `user-${crypto.randomUUID()}`;
  const passwordHash = hashPassword(parsed.data.password);

  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, role, saved_dietary_tags)
     VALUES (?, ?, ?, ?, 'member', '[]')`
  ).run(userId, email, displayName, passwordHash);

  const session = createSession(userId);
  res.cookie(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 14,
  });

  res.status(201).json({
    user: {
      id: userId,
      email,
      displayName,
      role: 'member',
      savedDietaryTags: [],
    },
  });
});

authRouter.post('/auth/login', authLimiter, (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const row = db
    .prepare(
      `SELECT id, email, display_name, password_hash, role, saved_dietary_tags
       FROM users WHERE email = ?`
    )
    .get(email) as
    | {
        id: string;
        email: string;
        display_name: string;
        password_hash: string;
        role: 'member' | 'moderator';
        saved_dietary_tags: string;
      }
    | undefined;

  if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
    res.status(401).json({ error: 'Email or password did not match.' });
    return;
  }

  const session = createSession(row.id);
  res.cookie(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 14,
  });

  res.json({
    user: {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      savedDietaryTags: JSON.parse(row.saved_dietary_tags) as DietaryTag[],
    },
  });
});

authRouter.post('/auth/logout', (req, res) => {
  const sessionId = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (sessionId) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
  }
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

authRouter.put('/account/preferences', requireAuth, (req: AuthedRequest, res) => {
  const parsed = preferencesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid dietary preferences.' });
    return;
  }

  db.prepare('UPDATE users SET saved_dietary_tags = ? WHERE id = ?').run(
    JSON.stringify(parsed.data.savedDietaryTags),
    req.user!.id
  );

  res.json({ savedDietaryTags: parsed.data.savedDietaryTags });
});

authRouter.get('/account/saved-posts', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT p.id, p.author_id, u.display_name as author_name, p.post_type,
              p.title, p.body, p.rescued_ingredient, p.helpful_count, p.status, p.created_at,
              (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.status = 'visible') as comment_count,
              EXISTS(SELECT 1 FROM post_reactions pr WHERE pr.post_id = p.id AND pr.user_id = ?) as viewer_helpful
       FROM saved_posts sp
       JOIN community_posts p ON p.id = sp.post_id
       JOIN users u ON u.id = p.author_id
       WHERE sp.user_id = ? AND p.status = 'visible'
       ORDER BY p.created_at DESC`
    )
    .all(req.user!.id, req.user!.id) as Array<{
    id: string;
    author_id: string;
    author_name: string;
    post_type: PostType;
    title: string;
    body: string;
    rescued_ingredient: string | null;
    helpful_count: number;
    status: 'visible' | 'hidden';
    created_at: string;
    comment_count: number;
    viewer_helpful: number;
  }>;

  const posts: CommunityPost[] = rows.map((r) => ({
    id: r.id,
    authorId: r.author_id,
    authorName: r.author_name,
    postType: r.post_type,
    title: r.title,
    body: r.body,
    rescuedIngredient: r.rescued_ingredient,
    helpfulCount: r.helpful_count,
    commentCount: r.comment_count,
    viewerHasHelpful: Boolean(r.viewer_helpful),
    viewerHasSaved: true,
    status: r.status,
    createdAt: r.created_at,
  }));

  res.json({ posts });
});
