'use client';

import { useEffect } from 'react';
import type { RefObject } from 'react';
import { MessageCircle, X } from 'lucide-react';
import BlogCommentsPanel from '@/components/BlogCommentsPanel';

type BlogCommentsWidgetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
};

type BlogCommentsCardProps = {
  blogId: string;
  cardRef: RefObject<HTMLElement | null>;
  onOpenChange: (isOpen: boolean) => void;
};

export function BlogCommentsTrigger({ isOpen, onOpenChange, triggerRef }: BlogCommentsWidgetProps) {
  return (
    <div className="blog-comments-widget">
      <button
        ref={triggerRef}
        type="button"
        className="blog-comments-widget__trigger"
        onClick={() => onOpenChange(!isOpen)}
        aria-label={isOpen ? 'Close comments' : 'Open comments'}
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'blog-comments-dialog' : undefined}
      >
        <MessageCircle size={19} aria-hidden="true" />
      </button>
    </div>
  );
}

export function BlogCommentsCard({ blogId, cardRef, onOpenChange }: BlogCommentsCardProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onOpenChange(false);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenChange]);

  return (
    <section
      ref={cardRef}
      className="blog-comments-widget__card"
      id="blog-comments-dialog"
      role="dialog"
      aria-modal="false"
      aria-labelledby="blog-comments-dialog-title"
    >
      <header className="blog-comments-widget__header">
        <div>
          <h2 id="blog-comments-dialog-title">Comments</h2>
          <p>Join the conversation</p>
        </div>
        <button
          type="button"
          className="blog-comments-widget__close"
          onClick={() => onOpenChange(false)}
          aria-label="Close comments"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </header>
      <div className="blog-comments-widget__content">
        <BlogCommentsPanel blogId={blogId} />
      </div>
    </section>
  );
}
