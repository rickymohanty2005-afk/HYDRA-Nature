import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Share2, Check } from 'lucide-react';
import { getStaticBlogBySlug, getRelatedBlogs, BlogItem } from '../data/blogsData';
import { useAppDispatch } from '../store';
import { addToCart, toggleCartDrawer } from '../store/cartSlice';

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';

export const BlogDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const dispatch = useAppDispatch();

  const [copied, setCopied] = useState(false);
  const [productAdded, setProductAdded] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const blog: BlogItem | undefined = slug ? getStaticBlogBySlug(slug) : undefined;
  const relatedBlogs: BlogItem[] = slug ? getRelatedBlogs(slug, 3) : [];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setAvatarFailed(false);
  }, [slug]);

  if (!blog) {
    return (
      <div
        className={`${DETAIL} flex min-h-[70vh] w-full items-center justify-center bg-[#FAF8F5] px-4 py-20 text-center text-[#0b0b0b]`}
      >
        <div className="max-w-md rounded-[10px] border border-[#e6e6e6] bg-white p-10">
          <p className={`${HEAD} m-0 text-[30px] font-normal uppercase`}>Article Not Found</p>
          <p className="mt-3 text-[15px] text-[#6b6b6b]">
            The article you are looking for may have been updated or moved.
          </p>
          <Link
            to="/blog"
            className={`${TECH} mt-7 inline-flex min-h-[52px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b]`}
          >
            All posts
          </Link>
        </div>
      </div>
    );
  }

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(window.location.href)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {
          // Clipboard permission denied or insecure context
        });
    }
  };

  const handleAddRecommended = () => {
    if (!blog.recommendedProduct) return;
    dispatch(
      addToCart({
        productId: blog.recommendedProduct.slug,
        name: blog.recommendedProduct.name,
        price: blog.recommendedProduct.price,
        originalPrice: blog.recommendedProduct.price,
        image: blog.recommendedProduct.image,
        size: 'Standard',
        quantity: 1,
      })
    );
    dispatch(toggleCartDrawer(true));
    setProductAdded(true);
    setTimeout(() => setProductAdded(false), 1600);
  };

  const formattedDate = new Date(blog.publishedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className={`${DETAIL} min-h-screen w-full bg-[#FAF8F5] text-[#0b0b0b]`}>
      {/* 1. HEADER + COVER PICTURE (.sh) */}
      <section
        className={`${WRAP} grid grid-cols-1 items-end gap-[6vw] pb-12 pt-14 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:pt-16`}
      >
        <div>
          <p className="m-0 text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]">
            <Link to="/blog" className="hover:text-[#0b0b0b] hover:underline">
              Blog
            </Link>{' '}
            /{' '}
            <Link
              to={`/blog?category=${encodeURIComponent(blog.category)}`}
              className="hover:text-[#0b0b0b] hover:underline"
            >
              {blog.category}
            </Link>{' '}
            / {formattedDate} · {blog.readTime}
          </p>

          <h1
            className={`${HEAD} mb-4 mt-3 text-[clamp(34px,4.2vw,60px)] font-normal uppercase leading-[1.04] tracking-[0.01em] [text-wrap:balance]`}
          >
            {blog.title}
          </h1>

          <p className="m-0 max-w-[32em] text-[clamp(17px,1.5vw,21px)] leading-[1.5] text-[#6b6b6b]">
            {blog.subtitle || blog.excerpt}
          </p>

          {/* Author & Share bar */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#e6e6e6] pt-4">
            <div className="flex items-center gap-3">
              {blog.author.avatar && !avatarFailed ? (
                <img
                  src={blog.author.avatar}
                  alt={blog.author.name}
                  onError={() => setAvatarFailed(true)}
                  className="h-10 w-10 rounded-full border border-[#e6e6e6] bg-[#f3f3f1] object-cover"
                />
              ) : (
                <span
                  className={`${TECH} flex h-10 w-10 items-center justify-center rounded-full border border-[#0b0b0b] bg-white text-[13px] font-semibold`}
                >
                  H24
                </span>
              )}
              <div>
                <b className={`${TECH} block text-[14px] font-semibold`}>{blog.author.name}</b>
                <span className="text-[12px] uppercase tracking-[0.06em] text-[#6b6b6b]">
                  {blog.author.role}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className={`${TECH} inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#e6e6e6] bg-white px-4 text-[12px] font-semibold uppercase tracking-[0.07em] transition-colors hover:border-[#0b0b0b]`}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{copied ? 'Link copied' : 'Share'}</span>
            </button>
          </div>
        </div>

        <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-[#f3f3f1]">
          <img
            src={blog.coverImage}
            style={{ objectPosition: blog.coverPosition }}
            alt={blog.title}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.dataset.fallbackApplied) {
                img.dataset.fallbackApplied = '1';
                img.src = '/images/herosection/launching-dekstop.webp';
              }
            }}
          />
        </div>
      </section>

      {/* 2. EDITORIAL PROSE BODY (.prose) */}
      <section className={`${WRAP} border-t border-[#e6e6e6] pb-16 pt-12`}>
        <div className="max-w-[70ch] space-y-10">
          {/* Key Takeaways */}
          {blog.keyTakeaways && blog.keyTakeaways.length > 0 && (
            <div className="border-t border-[#0b0b0b] pt-5">
              <h2
                className={`${HEAD} mb-3 mt-0 text-[20px] font-normal uppercase tracking-[0.02em]`}
              >
                Key takeaways
              </h2>
              <ul className="m-0 list-none border-b border-[#e6e6e6] p-0">
                {blog.keyTakeaways.map((item, idx) => (
                  <li
                    key={idx}
                    className="grid grid-cols-[26px_1fr] border-t border-[#e6e6e6] py-2.5 text-[15px] leading-[1.55]"
                  >
                    <span className={`${TECH} text-[13px] text-[#6b6b6b]`}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Sections */}
          {blog.sections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-4">
              <h2
                className={`${HEAD} m-0 text-[26px] font-normal uppercase leading-[1.15] tracking-[0.01em]`}
              >
                {section.heading}
              </h2>

              {section.body.map((p, pIdx) => (
                <p key={pIdx} className="m-0 text-[16px] leading-[1.7] text-[#0b0b0b]">
                  {p}
                </p>
              ))}

              {section.subpoints && section.subpoints.length > 0 && (
                <ul className="m-0 list-disc space-y-2 pl-5 text-[15px] leading-[1.6] text-[#6b6b6b]">
                  {section.subpoints.map((sub, subIdx) => (
                    <li key={subIdx}>{sub}</li>
                  ))}
                </ul>
              )}

              {section.quote && (
                <blockquote className="my-5 border-l-2 border-[#0b0b0b] pl-5">
                  <p className={`${HEAD} m-0 text-[21px] leading-[1.4]`}>“{section.quote}”</p>
                </blockquote>
              )}

              {section.takeaway && (
                <p
                  className={`${TECH} m-0 rounded-[6px] border border-[#e6e6e6] bg-[#f3f3f1] px-4 py-3 text-[14px] font-medium`}
                >
                  {section.takeaway}
                </p>
              )}
            </div>
          ))}

          

          {/* Tags */}
          {blog.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="mr-1 text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]">
                Tags
              </span>
              {blog.tags.map((tag) => (
                <span
                  key={tag}
                  className={`${TECH} rounded-full border border-[#e6e6e6] bg-white px-3 py-1 text-[12px] font-medium`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="pt-2">
            <Link
              to="/blog"
              className={`${TECH} inline-flex min-h-[52px] items-center justify-center rounded-[10px] border border-[#0b0b0b] px-6 text-[13px] font-semibold uppercase tracking-[0.08em] transition-colors hover:bg-[#0b0b0b] hover:text-white`}
            >
              All posts
            </Link>
          </div>
        </div>
      </section>

      {/* 3. RELATED ARTICLES (.bgrid) */}
      {relatedBlogs.length > 0 && (
        <section className={`${WRAP} border-t border-[#e6e6e6] pb-24 pt-14`}>
          <h2
            className={`${HEAD} mb-9 mt-0 text-[22px] font-normal uppercase leading-[1.1] tracking-[0.02em]`}
          >
            More from the blog
          </h2>
          <div
            className={`grid grid-cols-1 gap-x-[clamp(18px,2.6vw,40px)] gap-y-12 ${
              relatedBlogs.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
            }`}
          >
            {relatedBlogs.map((rel) => (
              <Link
                key={rel._id}
                to={`/blog/${rel.slug}`}
                className="group block text-inherit no-underline"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-[#f3f3f1]">
                  <img
                    loading="lazy"
                    decoding="async"
                    src={rel.coverImage}
                    style={{ objectPosition: rel.coverPosition }}
                    alt={rel.title}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = '1';
                        img.src = '/images/herosection/launching-dekstop.webp';
                      }
                    }}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <p className="mb-0 mt-3 text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]">
                  {new Date(rel.publishedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  · {rel.category} · {rel.readTime}
                </p>
                <h3
                  className={`${TECH} mb-1.5 mt-2 text-[19px] font-medium leading-[1.3] group-hover:underline`}
                >
                  {rel.title}
                </h3>
                <p className="m-0 line-clamp-2 text-[15px] text-[#6b6b6b]">{rel.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default BlogDetailsPage;
