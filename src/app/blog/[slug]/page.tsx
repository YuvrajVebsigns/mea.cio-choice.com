'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowUpLeft, ArrowUpRight, Link2 } from 'lucide-react';
import { FaFacebookF, FaInstagram, FaWhatsapp, FaXTwitter } from 'react-icons/fa6';
import { useEffect, useRef, useState } from 'react';
import useScrollAnimation from '../../../hooks/useScrollAnimation';
import { BlogCommentsCard, BlogCommentsTrigger } from '@/components/BlogCommentsWidget';
import BlogAuthorCard from '@/components/BlogAuthorCard';
import {
  fetchWebsiteBlogBySlug,
  fetchRelatedWebsiteBlogs,
  normalizeAuthorText,
  normalizeMediaUrl,
  type WebsiteBlogContentBlock,
  type WebsiteBlogDetailItem,
  type WebsiteBlogItem,
} from '@/services/blogs.service';

function AnimatedBlock({
  children,
  className = '',
  animationClass = 'animate-fade-in',
  initialTransform = 'translateY(24px)',
}: {
  children: React.ReactNode;
  className?: string;
  animationClass?: string;
  initialTransform?: string;
}) {
  const ref = useScrollAnimation<HTMLDivElement>({ animationClass, initialTransform });

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

function formatPublishedDate(value?: string) {
  if (!value) return '';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getBlogImage(blog?: WebsiteBlogDetailItem | null) {
  return (
    normalizeMediaUrl(blog?.featureImage) ||
    normalizeMediaUrl(blog?.seo?.ogImage) ||
    '/assets/blogs/blog-1.webp'
  );
}

function getBlogContentBlocks(blog?: WebsiteBlogDetailItem | null) {
  return Array.isArray(blog?.content?.blocks) ? blog.content.blocks : [];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function renderBlock(block: WebsiteBlogContentBlock | null | undefined, index: number) {
  if (!isObject(block)) return null;

  const key = typeof block.id === 'string' ? block.id : `${String(block.type ?? 'block')}-${index}`;
  const type = typeof block.type === 'string' ? block.type.toLowerCase() : '';
  const data = isObject(block.data) ? block.data : undefined;

  if (type === 'header') {
    const level = typeof data?.level === 'number' ? data.level : 2;
    const text = typeof data?.text === 'string' ? data.text.trim() : '';
    if (!text) return null;

    if (level <= 2) return <h2 key={key}>{text}</h2>;
    return <h3 key={key}>{text}</h3>;
  }

  if (type === 'paragraph') {
    const text = typeof data?.text === 'string' ? data.text.trim() : '';
    if (!text) return null;

    return (
      <p
        key={key}
        style={{ marginBottom: '18px', lineHeight: 1.8 }}
        dangerouslySetInnerHTML={{ __html: text }}
      />
    );
  }

  if (type === 'list') {
    const items = Array.isArray(data?.items)
      ? data.items.filter((item): item is string => typeof item === 'string')
      : [];

    if (!items.length) return null;

    return (
      <ul key={key} className="overview-list">
        {items.map((item) => (
          <li key={item}>
            <strong>{item}</strong>
          </li>
        ))}
      </ul>
    );
  }

  if (type === 'image') {
    const file = isObject(data?.file) ? data.file : undefined;
    const url = typeof file?.url === 'string' ? file.url : '';
    if (!url) return null;

    return (
      <div key={key} style={{ margin: '24px 0' }}>
        <Image
          src={url}
          alt={typeof data?.caption === 'string' ? data.caption : 'Blog image'}
          width={1200}
          height={675}
          unoptimized
        />
      </div>
    );
  }

  if (type === 'quote') {
    const text = typeof data?.text === 'string' ? data.text.trim() : '';
    if (!text) return null;

    return (
      <blockquote
        key={key}
        style={{ margin: '24px 0', paddingLeft: '18px', borderLeft: '3px solid #d11f26' }}
      >
        {text}
      </blockquote>
    );
  }

  if (type === 'delimiter') {
    return <hr key={key} style={{ margin: '24px 0' }} />;
  }

  return null;
}

export default function BlogDetailsPage() {
  const params = useParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : (params?.slug ?? '');

  const [blog, setBlog] = useState<WebsiteBlogDetailItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isAuthorOpen, setIsAuthorOpen] = useState(false);
  const [isAuthorLoading, setIsAuthorLoading] = useState(false);
  const [authorCardError, setAuthorCardError] = useState<string | null>(null);
  const [relatedAuthorPosts, setRelatedAuthorPosts] = useState<WebsiteBlogItem[] | null>(null);
  const commentsTriggerRef = useRef<HTMLButtonElement>(null);
  const commentsCardRef = useRef<HTMLElement>(null);
  const authorTriggerRef = useRef<HTMLButtonElement>(null);
  const authorCardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isCommentsOpen) return;

    function handleOutsidePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;

      if (
        commentsCardRef.current?.contains(target) ||
        commentsTriggerRef.current?.contains(target) ||
        authorTriggerRef.current?.contains(target)
      ) {
        return;
      }

      setIsCommentsOpen(false);
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isCommentsOpen]);

  useEffect(() => {
    if (!isAuthorOpen) return;

    function handleOutsidePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;

      if (authorCardRef.current?.contains(target) || authorTriggerRef.current?.contains(target)) {
        return;
      }

      setIsAuthorOpen(false);
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isAuthorOpen]);

  useEffect(() => {
    let isMounted = true;

    async function loadBlog() {
      if (!slug) {
        if (isMounted) {
          setError('Blog slug is missing.');
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      setError(null);
      setIsAuthorOpen(false);
      setRelatedAuthorPosts(null);
      setAuthorCardError(null);

      try {
        const response = await fetchWebsiteBlogBySlug(slug);

        if (isMounted) {
          setBlog(response);
          setError(response ? null : 'Blog not found.');
        }
      } catch (fetchError) {
        if (isMounted) {
          setBlog(null);
          setError(fetchError instanceof Error ? fetchError.message : 'Failed to load blog');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadBlog();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (isLoading) {
    return (
      <main className="blog-detail-page relative z-0">
        <div
          className="flex items-center justify-center"
          style={{
            minHeight: '70vh',
            paddingTop: '120px',
          }}
        >
          <div
            className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-[#8e0101]"
            aria-label="Loading"
          />
        </div>
      </main>
    );
  }

  if (error || !blog) {
    return (
      <main className="not-found-page">
        <Image src="/assets/404.png" alt="Blog Not Found" width={700} height={500} />

        <h1>Blog Not Found</h1>

        <p>
          The article you&apos;re looking for may have been moved, removed, or is no longer
          available. Discover our latest blogs and stay informed with fresh insights.
        </p>

        <Link href="/blog" className="backbutton">
          <div className="backbutton-icon">
            <ArrowUpRight size={18} />
          </div>

          <span>Back to Blog</span>
        </Link>
      </main>
    );
  }

  const blogDetails = blog;
  const displayTitle = blogDetails.title;
  const displayDate = formatPublishedDate(blogDetails.publishedAt);
  const displayImage = getBlogImage(blogDetails);
  const displayExcerpt = blogDetails.excerpt || blogDetails.seo?.metaDescription || '';
  const displayCategory = blogDetails.tags?.[0];
  const displayAuthor =
    normalizeAuthorText(blogDetails.author?.name) ||
    normalizeAuthorText(blogDetails.author?.fullName) ||
    'CORE Media Team';
  const contentBlocks = getBlogContentBlocks(blogDetails);
  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/blog/${slug}` : '';

  async function handleAuthorCardToggle() {
    setIsCommentsOpen(false);

    if (isAuthorOpen) {
      setIsAuthorOpen(false);
      return;
    }

    if (relatedAuthorPosts) {
      setIsAuthorOpen(true);
      return;
    }

    setIsAuthorLoading(true);
    setAuthorCardError(null);

    try {
      const posts = await fetchRelatedWebsiteBlogs(blogDetails);
      setRelatedAuthorPosts(posts);
      setIsAuthorOpen(true);
    } catch (authorError) {
      setAuthorCardError(
        authorError instanceof Error ? authorError.message : 'Failed to load author information.',
      );
    } finally {
      setIsAuthorLoading(false);
    }
  }

  function openExternal(url: string) {
    try {
      window.open(url, '_blank', 'noopener');
    } catch (_) {
      // ignore
    }
  }
  async function handleShareWhatsApp() {
    const waUrl = `https://web.whatsapp.com/send?text=${encodeURIComponent(shareUrl)}`;
    openExternal(waUrl);
    setShowShareOptions(false);
  }

  async function handleShareFacebook() {
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    openExternal(fbUrl);
    setShowShareOptions(false);
  }

  async function handleShareTwitter() {
    const twUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(displayTitle || '')}&url=${encodeURIComponent(shareUrl)}`;
    openExternal(twUrl);
    setShowShareOptions(false);
  }

  async function handleShareInstagram() {
    const igWeb = `https://www.instagram.com/?url=${encodeURIComponent(shareUrl)}`;
    openExternal(igWeb);
    setShowShareOptions(false);
  }

  // minimal helpers kept; unused icon components removed to satisfy linter

  async function copyLinkToClipboard() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      // Small UX feedback could be added here (toast), kept minimal per request
    } catch (_) {
      // ignore
    }
  }

  return (
    <main className="blog-detail">
      <article className="blog-detail__article">
        <AnimatedBlock
          className="blog-detail__cover"
          animationClass="animate-fade-in"
          initialTransform="translateY(28px)"
        >
          <Image
            src={displayImage}
            alt={displayTitle}
            width={1380}
            height={460}
            priority
            className="blog-detail__cover-image"
            unoptimized
          />
        </AnimatedBlock>

        <div className="blog-detail__layout">
          <div className="blog-detail__main">
            <AnimatedBlock
              className="blog-detail__header"
              animationClass="animate-fade-in-left"
              initialTransform="translateX(-24px)"
            >
              {displayCategory ? (
                <span className="blog-detail__category">{displayCategory}</span>
              ) : null}

              <div className="blog-detail__title-row">
                <h1 className="blog-detail__title">{displayTitle}</h1>
                {blog.id ? (
                  <BlogCommentsTrigger
                    isOpen={isCommentsOpen}
                    triggerRef={commentsTriggerRef}
                    onOpenChange={(isOpen) => {
                      setIsCommentsOpen(isOpen);
                      if (isOpen) setIsAuthorOpen(false);
                    }}
                  />
                ) : null}
              </div>
            </AnimatedBlock>

            {isCommentsOpen && blog.id ? (
              <BlogCommentsCard
                blogId={String(blog.id)}
                cardRef={commentsCardRef}
                onOpenChange={setIsCommentsOpen}
              />
            ) : null}

            <AnimatedBlock
              className="blog-detail__intro"
              animationClass="animate-fade-in"
              initialTransform="translateY(12px)"
            >
              {displayExcerpt ? <p className="blog-detail__excerpt">{displayExcerpt}</p> : null}
              <div className="blog-detail__meta">
                {displayDate ? (
                  <div>
                    Published on <time dateTime={blog.publishedAt}>{displayDate}</time>
                  </div>
                ) : null}
                <div>
                  By{' '}
                  {blog.author ? (
                    <button
                      ref={authorTriggerRef}
                      type="button"
                      className="blog-detail__author-trigger"
                      onClick={() => void handleAuthorCardToggle()}
                      disabled={isAuthorLoading}
                      aria-busy={isAuthorLoading}
                      aria-expanded={isAuthorOpen}
                      aria-controls={isAuthorOpen ? 'blog-author-card' : undefined}
                    >
                      {displayAuthor}
                    </button>
                  ) : (
                    <strong>{displayAuthor}</strong>
                  )}
                </div>
              </div>
              {authorCardError ? (
                <p className="blog-detail__author-error" role="alert">
                  {authorCardError}
                </p>
              ) : null}
            </AnimatedBlock>

            {isAuthorOpen && blog.author && relatedAuthorPosts ? (
              <BlogAuthorCard
                author={blog.author}
                authorName={displayAuthor}
                relatedPosts={relatedAuthorPosts}
                cardRef={authorCardRef}
                onClose={() => setIsAuthorOpen(false)}
              />
            ) : null}

            <AnimatedBlock
              className="blog-detail__body"
              animationClass="animate-fade-in"
              initialTransform="translateY(18px)"
            >
              {contentBlocks.map((block, index) => renderBlock(block, index))}
            </AnimatedBlock>

            <div className="blog-detail__share-row">
              <Link href="/blog" className="blog-detail__back-bottom">
                Back to Blog
                <span aria-hidden="true">
                  <ArrowUpLeft size={16} />
                </span>
              </Link>

              <div className="blog-detail__share-wrap">
                <button
                  type="button"
                  className="blog-detail__share-button"
                  onClick={() => setShowShareOptions((current) => !current)}
                  aria-expanded={showShareOptions}
                  aria-haspopup="menu"
                  id="share-button"
                >
                  Share Blog
                  <span aria-hidden="true">
                    <ArrowUpRight size={16} />
                  </span>
                </button>

                {showShareOptions ? (
                  <div
                    className="blog-detail__share-popup"
                    role="menu"
                    aria-labelledby="share-button"
                  >
                    <button
                      type="button"
                      onClick={handleShareWhatsApp}
                      className="share-option whatsapp blog-detail__share-option"
                      role="menuitem"
                      aria-label="Share on WhatsApp"
                      title="WhatsApp"
                    >
                      <FaWhatsapp size={19} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleShareFacebook}
                      className="share-option facebook blog-detail__share-option"
                      role="menuitem"
                      aria-label="Share on Facebook"
                      title="Facebook"
                    >
                      <FaFacebookF size={17} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleShareTwitter}
                      className="share-option twitter blog-detail__share-option"
                      role="menuitem"
                      aria-label="Share on X"
                      title="X"
                    >
                      <FaXTwitter size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleShareInstagram}
                      className="share-option instagram blog-detail__share-option"
                      role="menuitem"
                      aria-label="Share on Instagram"
                      title="Instagram"
                    >
                      <FaInstagram size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={copyLinkToClipboard}
                      className="share-option copy blog-detail__share-option"
                      role="menuitem"
                      aria-label="Copy blog link"
                      title="Copy link"
                    >
                      <Link2 size={17} aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </article>
    </main>
  );
}
