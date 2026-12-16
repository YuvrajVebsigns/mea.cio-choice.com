'use client';

import Image from 'next/image';
import { useEffect } from 'react';
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn, FaXTwitter } from 'react-icons/fa6';
import { Globe, X } from 'lucide-react';
import type { RefObject } from 'react';
import type { IconType } from 'react-icons';
import Link from 'next/link';
import {
  normalizeAuthorText,
  normalizeMediaUrl,
  type WebsiteBlogAuthor,
  type WebsiteBlogItem,
} from '@/services/blogs.service';

type BlogAuthorCardProps = {
  author: WebsiteBlogAuthor;
  authorName: string;
  relatedPosts: WebsiteBlogItem[];
  cardRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

type SocialKey = 'linkedin' | 'x' | 'github' | 'website' | 'facebook' | 'instagram';

const socialIcons: {
  key: SocialKey;
  label: string;
  Icon: IconType | typeof Globe;
}[] = [
  { key: 'linkedin', label: 'LinkedIn', Icon: FaLinkedinIn },
  { key: 'x', label: 'X', Icon: FaXTwitter },
  { key: 'github', label: 'GitHub', Icon: FaGithub },
  { key: 'website', label: 'Website', Icon: Globe },
  { key: 'facebook', label: 'Facebook', Icon: FaFacebookF },
  { key: 'instagram', label: 'Instagram', Icon: FaInstagram },
];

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

function getSocialUrl(author: WebsiteBlogAuthor, key: SocialKey) {
  const nested = author.socialLinks;
  const value = {
    linkedin: nested?.linkedin || nested?.linkedIn || author.linkedin || author.linkedinUrl,
    x: nested?.x || nested?.twitter || author.x || author.twitter || author.twitterUrl,
    github: nested?.github || author.github,
    website: nested?.website || author.website,
    facebook: nested?.facebook || author.facebook,
    instagram: nested?.instagram || author.instagram,
  }[key];

  return normalizeAuthorText(value);
}

function getNestedAuthorText(value: unknown, key: string) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return '';

  return normalizeAuthorText((value as Record<string, unknown>)[key]);
}

export default function BlogAuthorCard({
  author,
  authorName,
  relatedPosts,
  cardRef,
  onClose,
}: BlogAuthorCardProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const image = normalizeMediaUrl(author.profileImage ?? author.avatar);
  const company = normalizeAuthorText(author.company) || normalizeAuthorText(author.companyName);
  const role =
    normalizeAuthorText(author.role) ||
    normalizeAuthorText(author.designation) ||
    getNestedAuthorText(author.company, 'designation') ||
    getNestedAuthorText(author.companyName, 'designation');
  const linkedinUrl = getSocialUrl(author, 'linkedin');
  const linkedinLabel = linkedinUrl.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
  const socials = socialIcons
    .map((social) => ({ ...social, url: getSocialUrl(author, social.key) }))
    .filter((social) => social.url && social.key !== 'linkedin');
  const firstName = authorName.trim().split(/\s+/)[0] || authorName;

  return (
    <section
      ref={cardRef}
      className="blog-author-card"
      id="blog-author-card"
      role="dialog"
      aria-modal="false"
      aria-label={`${authorName} author information`}
    >
      <header className="blog-author-card__header">
        <div className="blog-author-card__identity">
          <div className="blog-author-card__avatar">
            {image ? (
              <Image src={image} alt="" width={52} height={52} unoptimized />
            ) : (
              <span aria-hidden="true">
                {authorName
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join('')}
              </span>
            )}
          </div>
          <div className="blog-author-card__identity-text">
            <h2>{authorName}</h2>
            <p>
              {role || company ? (
                <>
                  {role}
                  {role && company ? ' at ' : ''}
                  {company ? <strong>{company}</strong> : null}
                </>
              ) : (
                'Blog author'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="blog-author-card__close"
          onClick={onClose}
          aria-label="Close author information"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </header>

      {linkedinUrl ? (
        <a
          className="blog-author-card__linkedin"
          href={/^https?:\/\//i.test(linkedinUrl) ? linkedinUrl : `https://${linkedinUrl}`}
          target="_blank"
          rel="noreferrer"
        >
          <span className="blog-author-card__linkedin-icon">
            <FaLinkedinIn size={22} aria-hidden="true" />
          </span>
          <span className="blog-author-card__linkedin-copy">
            <strong>Connect on LinkedIn</strong>
            <small>{linkedinLabel}</small>
          </span>
        </a>
      ) : null}

      {relatedPosts.length ? (
        <section className="blog-author-card__posts" aria-label={`More posts by ${authorName}`}>
          <h3>More from {firstName}</h3>
          {relatedPosts.map((post) => {
            const publishedDate = formatPublishedDate(post.publishedAt);

            return (
              <article className="blog-author-card__post" key={post.id}>
                <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                {publishedDate ? <time dateTime={post.publishedAt}>{publishedDate}</time> : null}
              </article>
            );
          })}
          <Link className="blog-author-card__all-posts" href="/blog">
            View all posts
          </Link>
        </section>
      ) : null}

      {socials.length ? (
        <nav className="blog-author-card__socials" aria-label={`${authorName} social links`}>
          {socials.map(({ key, label, Icon, url }) => (
            <a key={key} href={url} target="_blank" rel="noreferrer" aria-label={label}>
              <Icon size={15} aria-hidden="true" />
            </a>
          ))}
        </nav>
      ) : null}
    </section>
  );
}
