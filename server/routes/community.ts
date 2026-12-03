import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db';
import {
  requireAuth,
  requireModerator,
  type AuthedRequest,
} from '../auth';
import {
  createCommentSchema,
  createPostSchema,
  moderationDecisionSchema,
  rateLimit,
  reportPostSchema,
  sanitizePlainText,
} from '../validation';
import type {
  CommunityComment,
  CommunityPost,
  PostReportItem,
  PostType,
} from '../../src/types';

export const communityRouter = Router();

const writeLimiter = rateLimit({
  keyPrefix: 'community-write',
  maxRequests: 15,
  windowMs: 5 * 60 * 1000,
});

function queryPostRow(postId: string, viewerId: string | null): CommunityPost | null {
  const r = db
    .prepare(
      `SELECT p.id, p.author_id, u.display_name as author_name, p.post_type,
              p.title, p.body, p.rescued_ingredient, p.helpful_count, p.status, p.created_at,
              (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.status = 'visible') as comment_count,
              EXISTS(SELECT 1 FROM post_reactions pr WHERE pr.post_id = p.id AND pr.user_id = ?) as viewer_helpful,
              EXISTS(SELECT 1 FROM saved_posts sp WHERE sp.post_id = p.id AND sp.user_id = ?) as viewer_saved
       FROM community_posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.id = ? AND p.status = 'visible'`
    )
    .get(viewerId ?? '', viewerId ?? '', postId) as
    | {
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
      viewer_saved: number;
    }
    | undefined;

  if (!r) return null;
  return {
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
    viewerHasSaved: Boolean(r.viewer_saved),
    status: r.status,
    createdAt: r.created_at,
  };
}

communityRouter.get('/community/posts', (req: AuthedRequest, res) => {
  const viewerId = req.user?.id ?? '';
  const filterType = req.query.type as string | undefined;
  const validTypes = new Set(['tip', 'rescue', 'remix', 'question']);

  const sql = validTypes.has(filterType ?? '')
    ? `SELECT p.id, p.author_id, u.display_name as author_name, p.post_type,
              p.title, p.body, p.rescued_ingredient, p.helpful_count, p.status, p.created_at,
              (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.status = 'visible') as comment_count,
              EXISTS(SELECT 1 FROM post_reactions pr WHERE pr.post_id = p.id AND pr.user_id = ?) as viewer_helpful,
              EXISTS(SELECT 1 FROM saved_posts sp WHERE sp.post_id = p.id AND sp.user_id = ?) as viewer_saved
       FROM community_posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.status = 'visible' AND p.post_type = ?
       ORDER BY p.created_at DESC`
    : `SELECT p.id, p.author_id, u.display_name as author_name, p.post_type,
              p.title, p.body, p.rescued_ingredient, p.helpful_count, p.status, p.created_at,
              (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.status = 'visible') as comment_count,
              EXISTS(SELECT 1 FROM post_reactions pr WHERE pr.post_id = p.id AND pr.user_id = ?) as viewer_helpful,
              EXISTS(SELECT 1 FROM saved_posts sp WHERE sp.post_id = p.id AND sp.user_id = ?) as viewer_saved
       FROM community_posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.status = 'visible'
       ORDER BY p.created_at DESC`;

  const rows = (
    validTypes.has(filterType ?? '')
      ? db.prepare(sql).all(viewerId, viewerId, filterType!)
      : db.prepare(sql).all(viewerId, viewerId)
  ) as Array<{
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
    viewer_saved: number;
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
    viewerHasSaved: Boolean(r.viewer_saved),
    status: r.status,
    createdAt: r.created_at,
  }));

  res.json({ posts });
});

communityRouter.get('/community/posts/:id', (req: AuthedRequest, res) => {
  const post = queryPostRow(String(req.params.id), req.user?.id ?? null);
  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const commentRows = db
    .prepare(
      `SELECT c.id, c.post_id, c.author_id, u.display_name as author_name,
              c.body, c.status, c.created_at
       FROM community_comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.post_id = ? AND c.status = 'visible'
       ORDER BY c.created_at ASC`
    )
    .all(post.id) as Array<{
      id: string;
      post_id: string;
      author_id: string;
      author_name: string;
      body: string;
      status: 'visible' | 'hidden';
      created_at: string;
    }>;

  const comments: CommunityComment[] = commentRows.map((c) => ({
    id: c.id,
    postId: c.post_id,
    authorId: c.author_id,
    authorName: c.author_name,
    body: c.body,
    status: c.status,
    createdAt: c.created_at,
  }));

  res.json({ post, comments });
});

communityRouter.post('/community/posts', requireAuth, writeLimiter, (req: AuthedRequest, res) => {
  const parsed = createPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid post.' });
    return;
  }

  const id = `post-${crypto.randomUUID()}`;
  const title = sanitizePlainText(parsed.data.title);
  const body = sanitizePlainText(parsed.data.body);
  const rescuedIngredient = parsed.data.rescuedIngredient
    ? sanitizePlainText(parsed.data.rescuedIngredient)
    : null;

  db.prepare(
    `INSERT INTO community_posts (id, author_id, post_type, title, body, rescued_ingredient, helpful_count, status)
     VALUES (?, ?, ?, ?, ?, ?, 0, 'visible')`
  ).run(id, req.user!.id, parsed.data.postType, title, body, rescuedIngredient);

  const created = queryPostRow(id, req.user!.id);
  res.status(201).json({ post: created });
});

communityRouter.post(
  '/community/posts/:id/comments',
  requireAuth,
  writeLimiter,
  (req: AuthedRequest, res) => {
    const postId = String(req.params.id);
    const exists = db
      .prepare("SELECT id FROM community_posts WHERE id = ? AND status = 'visible'")
      .get(postId) as { id: string } | undefined;

    if (!exists) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const parsed = createCommentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid comment.' });
      return;
    }

    const id = `comment-${crypto.randomUUID()}`;
    const body = sanitizePlainText(parsed.data.body);

    db.prepare(
      `INSERT INTO community_comments (id, post_id, author_id, body, status)
       VALUES (?, ?, ?, ?, 'visible')`
    ).run(id, postId, req.user!.id, body);

    res.status(201).json({
      comment: {
        id,
        postId,
        authorId: req.user!.id,
        authorName: req.user!.displayName,
        body,
        status: 'visible',
        createdAt: new Date().toISOString(),
      },
    });
  }
);

communityRouter.post('/community/posts/:id/helpful', requireAuth, (req: AuthedRequest, res) => {
  const postId = String(req.params.id);
  const exists = db
    .prepare("SELECT id FROM community_posts WHERE id = ? AND status = 'visible'")
    .get(postId) as { id: string } | undefined;

  if (!exists) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const already = db
    .prepare('SELECT 1 FROM post_reactions WHERE user_id = ? AND post_id = ?')
    .get(req.user!.id, postId);

  if (already) {
    db.prepare('DELETE FROM post_reactions WHERE user_id = ? AND post_id = ?').run(
      req.user!.id,
      postId
    );
    db.prepare(
      'UPDATE community_posts SET helpful_count = MAX(0, helpful_count - 1) WHERE id = ?'
    ).run(postId);
  } else {
    db.prepare('INSERT INTO post_reactions (user_id, post_id) VALUES (?, ?)').run(
      req.user!.id,
      postId
    );
    db.prepare('UPDATE community_posts SET helpful_count = helpful_count + 1 WHERE id = ?').run(
      postId
    );
  }

  const updated = queryPostRow(postId, req.user!.id);
  res.json({ post: updated });
});

communityRouter.post('/community/posts/:id/save', requireAuth, (req: AuthedRequest, res) => {
  const postId = String(req.params.id);
  const exists = db
    .prepare("SELECT id FROM community_posts WHERE id = ? AND status = 'visible'")
    .get(postId) as { id: string } | undefined;

  if (!exists) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const already = db
    .prepare('SELECT 1 FROM saved_posts WHERE user_id = ? AND post_id = ?')
    .get(req.user!.id, postId);

  if (already) {
    db.prepare('DELETE FROM saved_posts WHERE user_id = ? AND post_id = ?').run(
      req.user!.id,
      postId
    );
  } else {
    db.prepare('INSERT INTO saved_posts (user_id, post_id) VALUES (?, ?)').run(
      req.user!.id,
      postId
    );
  }

  const updated = queryPostRow(postId, req.user!.id);
  res.json({ post: updated });
});

communityRouter.post('/community/posts/:id/report', writeLimiter, (req: AuthedRequest, res) => {
  const postId = String(req.params.id);
  const exists = db
    .prepare("SELECT id FROM community_posts WHERE id = ? AND status = 'visible'")
    .get(postId) as { id: string } | undefined;

  if (!exists) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const parsed = reportPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid report.' });
    return;
  }

  const reportId = `report-${crypto.randomUUID()}`;
  db.prepare(
    `INSERT INTO post_reports (id, post_id, reporter_id, reason, status)
     VALUES (?, ?, ?, ?, 'open')`
  ).run(reportId, postId, req.user?.id ?? null, sanitizePlainText(parsed.data.reason));

  res.status(201).json({ ok: true, message: 'Thank you. Our moderators will review this post.' });
});

communityRouter.get(
  '/community/moderation/reports',
  requireModerator,
  (_req, res) => {
    const rows = db
      .prepare(
        `SELECT r.id, r.post_id, p.title as post_title, p.body as post_body,
                u.display_name as post_author_name, r.reason, r.status, r.created_at
         FROM post_reports r
         JOIN community_posts p ON p.id = r.post_id
         JOIN users u ON u.id = p.author_id
         WHERE r.status = 'open'
         ORDER BY r.created_at DESC`
      )
      .all() as Array<{
        id: string;
        post_id: string;
        post_title: string;
        post_body: string;
        post_author_name: string;
        reason: string;
        status: 'open' | 'resolved' | 'dismissed';
        created_at: string;
      }>;

    const reports: PostReportItem[] = rows.map((r) => ({
      id: r.id,
      postId: r.post_id,
      postTitle: r.post_title,
      postBody: r.post_body,
      postAuthorName: r.post_author_name,
      reason: r.reason,
      status: r.status,
      createdAt: r.created_at,
    }));

    res.json({ reports });
  }
);

communityRouter.post(
  '/community/moderation/reports/:reportId',
  requireModerator,
  (req, res) => {
    const reportId = String(req.params.reportId);
    const parsed = moderationDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid moderation action.' });
      return;
    }

    const report = db
      .prepare('SELECT id, post_id FROM post_reports WHERE id = ?')
      .get(reportId) as { id: string; post_id: string } | undefined;

    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    if (parsed.data.action === 'hide') {
      db.prepare("UPDATE community_posts SET status = 'hidden' WHERE id = ?").run(
        report.post_id
      );
      db.prepare("UPDATE post_reports SET status = 'resolved' WHERE post_id = ?").run(
        report.post_id
      );
    } else {
      db.prepare("UPDATE post_reports SET status = 'dismissed' WHERE id = ?").run(
        reportId
      );
    }

    res.json({ ok: true });
  }
);

// NEW: authors (and moderators) can delete a post
communityRouter.delete('/community/posts/:id', requireAuth, (req: AuthedRequest, res) => {
  const postId = String(req.params.id);
  const post = db
    .prepare('SELECT author_id FROM community_posts WHERE id = ?')
    .get(postId) as { author_id: string } | undefined;

  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const isOwner = post.author_id === req.user!.id;
  const isModerator = req.user!.role === 'moderator';
  if (!isOwner && !isModerator) {
    res.status(403).json({ error: 'You can only delete your own posts.' });
    return;
  }

  db.prepare('DELETE FROM community_posts WHERE id = ?').run(postId);
  res.json({ ok: true });
});