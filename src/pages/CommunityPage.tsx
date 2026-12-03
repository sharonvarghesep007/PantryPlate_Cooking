import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Flag,
  Heart,
  MessageCircle,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { CommunityComment, CommunityPost, PostType } from '../types';

const POST_TYPE_META: Record<PostType, { label: string; badgeClass: string }> = {
  tip: {
    label: 'Tip',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]',
  },
  rescue: {
    label: 'I rescued this from the bin',
    badgeClass: 'bg-[var(--star-bg)] text-[var(--star-text)]',
  },
  remix: {
    label: 'Recipe remix',
    badgeClass: 'bg-[var(--accent-warm-soft)] text-[var(--accent-warm-text)]',
  },
  question: {
    label: 'Question',
    badgeClass: 'bg-[var(--bg-subtle)] text-[var(--text-primary)]',
  },
};

export function CommunityPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filterType, setFilterType] = useState<'all' | PostType>('all');
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // New Post form state
  const [showNewForm, setShowNewForm] = useState(false);
  const [postType, setPostType] = useState<PostType>('tip');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [rescuedIngredient, setRescuedIngredient] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Expanded post comments & report state
  const [openPostId, setOpenPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommunityComment[]>>({});
  const [commentDraft, setCommentDraft] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);

  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const url =
        filterType === 'all'
          ? '/api/community/posts'
          : `/api/community/posts?type=${filterType}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = (await res.json()) as { posts: CommunityPost[] };
        setPosts(data.posts);
      }
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const loadComments = async (postId: string) => {
    const res = await fetch(`/api/community/posts/${postId}`);
    if (res.ok) {
      const data = (await res.json()) as { comments: CommunityComment[] };
      setCommentsByPost((prev) => ({ ...prev, [postId]: data.comments }));
    }
  };

  const toggleComments = async (postId: string) => {
    if (openPostId === postId) {
      setOpenPostId(null);
      return;
    }
    setOpenPostId(postId);
    setCommentDraft('');
    setCommentError(null);
    await loadComments(postId);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittingPost(true);
    try {
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postType,
          title,
          body,
          rescuedIngredient,
          website: honeypot,
        }),
      });
      const data = (await res.json()) as { post?: CommunityPost; error?: string };
      if (!res.ok || !data.post) {
        setFormError(data.error || 'Could not publish your post.');
        return;
      }
      setPosts((prev) => [data.post!, ...prev]);
      setTitle('');
      setBody('');
      setRescuedIngredient('');
      setShowNewForm(false);
      setStatusMessage('Your post is live! Thanks for sharing with the kitchen community.');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    const res = await fetch(`/api/community/posts/${postId}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (openPostId === postId) setOpenPostId(null);
      setStatusMessage('Your post was deleted.');
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setStatusMessage(data.error || 'Could not delete the post.');
    }
  };

  const handleToggleHelpful = async (postId: string) => {
    if (!user) {
      setStatusMessage('Please sign in on the Account page to mark posts as helpful.');
      return;
    }
    const res = await fetch(`/api/community/posts/${postId}/helpful`, { method: 'POST' });
    if (res.ok) {
      const data = (await res.json()) as { post: CommunityPost };
      setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
    }
  };

  const handleToggleSave = async (postId: string) => {
    if (!user) {
      setStatusMessage('Please sign in on the Account page to save posts.');
      return;
    }
    const res = await fetch(`/api/community/posts/${postId}/save`, { method: 'POST' });
    if (res.ok) {
      const data = (await res.json()) as { post: CommunityPost };
      setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
    }
  };

  const handleAddComment = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    setCommentError(null);
    const res = await fetch(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: commentDraft, website: '' }),
    });
    const data = (await res.json()) as { comment?: CommunityComment; error?: string };
    if (!res.ok || !data.comment) {
      setCommentError(data.error || 'Could not post comment.');
      return;
    }
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] ?? []), data.comment!],
    }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p
      )
    );
    setCommentDraft('');
  };

  const handleReportSubmit = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const res = await fetch(`/api/community/posts/${postId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reportReason }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (res.ok) {
      setReportingPostId(null);
      setReportReason('');
      setStatusMessage(data.message || 'Report received. Thank you.');
    } else {
      setStatusMessage(data.error || 'Could not send report.');
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">
            Kitchen Community
          </h1>
          <p className="mt-1 mb-0 text-base text-[var(--text-secondary)]">
            Warm tips, food rescues, and simple meal ideas shared by home cooks.
          </p>
        </div>

        {user ? (
          <button
            type="button"
            aria-expanded={showNewForm}
            onClick={() => setShowNewForm((v) => !v)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{showNewForm ? 'Close form' : 'Share a post'}</span>
          </button>
        ) : (
          <Link
            to="/account"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-bold text-[var(--accent-primary-text)] no-underline hover:bg-[var(--accent-primary-hover)]"
          >
            Sign in to share or save
          </Link>
        )}
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] p-3.5 text-sm font-semibold text-[var(--accent-soft-text)]"
        >
          {statusMessage}
        </div>
      )}

      {/* New Post Form (Signed-in Users) */}
      {user && showNewForm && (
        <form
          onSubmit={handleCreatePost}
          className="flex flex-col gap-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6"
        >
          <h2 className="m-0 text-xl font-bold text-[var(--text-primary)]">
            Share with fellow cooks
          </h2>

          <div>
            <label
              htmlFor="new-post-type"
              className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
            >
              Post type
            </label>
            <select
              id="new-post-type"
              value={postType}
              onChange={(e) => setPostType(e.target.value as PostType)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--text-primary)]"
            >
              <option value="tip">Tip</option>
              <option value="rescue">I rescued this from the bin</option>
              <option value="remix">Recipe remix</option>
              <option value="question">Question</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="new-post-title"
              className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
            >
              Title
            </label>
            <input
              id="new-post-title"
              type="text"
              required
              minLength={5}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Turned stale bread into quick garlic croutons"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="new-post-ingredient"
              className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
            >
              Ingredient rescued or featured (optional)
            </label>
            <input
              id="new-post-ingredient"
              type="text"
              maxLength={40}
              value={rescuedIngredient}
              onChange={(e) => setRescuedIngredient(e.target.value)}
              placeholder="e.g. Spinach, Bread, Bananas"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="new-post-body"
              className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
            >
              Your story, tip, or question
            </label>
            <textarea
              id="new-post-body"
              required
              minLength={10}
              maxLength={1500}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Keep it friendly and simple so anyone can try it..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 text-base text-[var(--text-primary)]"
            />
          </div>

          {/* Honeypot field hidden from screen readers and keyboard */}
          <input
            type="text"
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            name="website"
          />

          {formError && (
            <p role="alert" className="m-0 text-sm font-bold text-[var(--danger-text)]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="min-h-[44px] rounded-xl border border-[var(--border-strong)] px-4 text-sm font-bold text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingPost}
              className="min-h-[44px] rounded-xl bg-[var(--accent-primary)] px-6 text-sm font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
            >
              {submittingPost ? 'Publishing...' : 'Publish post'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div
        role="group"
        aria-label="Filter community posts by type"
        className="flex flex-wrap gap-2"
      >
        {(
          [
            ['all', 'All posts'],
            ['tip', 'Tip'],
            ['rescue', 'I rescued this from the bin'],
            ['remix', 'Recipe remix'],
            ['question', 'Question'],
          ] as Array<['all' | PostType, string]>
        ).map(([val, label]) => {
          const active = filterType === val;
          return (
            <button
              key={val}
              type="button"
              aria-pressed={active}
              onClick={() => setFilterType(val)}
              className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-bold transition-colors ${active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Feed */}
      {loading ? (
        <p className="py-8 text-center text-base text-[var(--text-secondary)]">
          Loading community posts...
        </p>
      ) : posts.length === 0 ? (
        <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-base text-[var(--text-secondary)]">
          No posts in this topic yet. Be the first to share!
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {posts.map((post) => {
            const meta = POST_TYPE_META[post.postType];
            const isOpen = openPostId === post.id;
            const comments = commentsByPost[post.id] ?? [];
            const canDelete =
              !!user &&
              (user.id === post.authorId ||
                (user as { role?: string }).role === 'moderator');

            return (
              <li
                key={post.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    {post.rescuedIngredient && (
                      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                        {post.rescuedIngredient}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    By {post.authorName}
                  </span>
                </div>

                <h2 className="m-0 text-xl font-bold text-[var(--text-primary)]">
                  {post.title}
                </h2>
                <p className="mt-2 mb-4 text-base leading-relaxed text-[var(--text-secondary)]">
                  {post.body}
                </p>

                {/* Action Row (no downvotes — warm helpful reaction only) */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    aria-pressed={post.viewerHasHelpful}
                    onClick={() => handleToggleHelpful(post.id)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-bold transition-colors ${post.viewerHasHelpful
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${post.viewerHasHelpful ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Helpful ({post.helpfulCount})</span>
                  </button>

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleComments(post.id)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {post.commentCount}{' '}
                      {post.commentCount === 1 ? 'Comment' : 'Comments'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={post.viewerHasSaved}
                    onClick={() => handleToggleSave(post.id)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-bold ${post.viewerHasSaved
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${post.viewerHasSaved ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{post.viewerHasSaved ? 'Saved' : 'Save'}</span>
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm font-bold text-[var(--danger-text)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setReportingPostId((cur) => (cur === post.id ? null : post.id))
                    }
                    className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Report</span>
                  </button>
                </div>

                {/* Report Box */}
                {reportingPostId === post.id && (
                  <form
                    onSubmit={(e) => handleReportSubmit(e, post.id)}
                    className="mt-3 flex flex-col gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <label
                      htmlFor={`report-${post.id}`}
                      className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]"
                    >
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      Tell moderators what feels unsafe or off-topic
                    </label>
                    <input
                      id={`report-${post.id}`}
                      type="text"
                      required
                      minLength={5}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="e.g. Spam link or unkind comment"
                      className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReportingPostId(null)}
                        className="min-h-[44px] rounded-lg px-3 text-xs font-bold text-[var(--text-secondary)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-primary-text)]"
                      >
                        Send report
                      </button>
                    </div>
                  </form>
                )}

                {/* Comments Thread */}
                {isOpen && (
                  <div className="mt-4 flex flex-col gap-3 rounded-xl bg-[var(--bg-elevated)] p-4">
                    <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                      Comments
                    </h3>

                    {comments.length === 0 ? (
                      <p className="m-0 text-sm text-[var(--text-secondary)]">
                        No comments yet.
                      </p>
                    ) : (
                      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                        {comments.map((c) => (
                          <li
                            key={c.id}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                          >
                            <p className="m-0 text-xs font-bold text-[var(--text-primary)]">
                              {c.authorName}
                            </p>
                            <p className="mt-1 mb-0 text-sm text-[var(--text-secondary)]">
                              {c.body}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}

                    {user ? (
                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="mt-1 flex flex-col gap-2 sm:flex-row"
                      >
                        <label htmlFor={`comment-input-${post.id}`} className="sr-only">
                          Add a helpful comment
                        </label>
                        <input
                          id={`comment-input-${post.id}`}
                          type="text"
                          required
                          minLength={2}
                          maxLength={600}
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="Write a warm, helpful reply..."
                          className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
                        />
                        <button
                          type="submit"
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>Reply</span>
                        </button>
                      </form>
                    ) : (
                      <p className="m-0 text-xs text-[var(--text-secondary)]">
                        <Link to="/account" className="font-bold text-[var(--accent-primary)]">
                          Sign in
                        </Link>{' '}
                        to leave a comment.
                      </p>
                    )}

                    {commentError && (
                      <p role="alert" className="m-0 text-xs font-bold text-[var(--danger-text)]">
                        {commentError}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}