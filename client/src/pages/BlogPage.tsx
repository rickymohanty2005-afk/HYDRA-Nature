import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PREDEFINED_BLOGS, BlogItem } from '../data/blogsData';

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';

export const BlogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentCategory = searchParams.get('category') || 'All';
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Derive categories dynamically from blogsData.ts
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(PREDEFINED_BLOGS.map((b) => b.category)))],
    []
  );

  const handleCategoryClick = (cat: string) => {
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  const filteredBlogs = useMemo(() => {
    return PREDEFINED_BLOGS.filter((b) => {
      const matchesCat = currentCategory === 'All' || b.category === currentCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.subtitle && b.subtitle.toLowerCase().includes(q)) ||
        b.excerpt.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [currentCategory, searchQuery]);

  return (
    <div className={`${DETAIL} min-h-screen w-full bg-[#FAF8F5] text-[#0b0b0b]`}>
      {/* 1. BLOG HERO (.ihero) */}
      <section
        className={`${WRAP} grid grid-cols-1 items-end gap-[4vw] pb-10 pt-16 md:grid-cols-2`}
      >
        <h1
          className={`${HEAD} m-0 my-2.5 text-[clamp(40px,5vw,72px)] font-normal uppercase leading-none tracking-[0.01em] [text-wrap:balance]`}
        >
          Blog
        </h1>
        <p className="m-0 max-w-[32em] text-[clamp(18px,1.6vw,22px)] leading-[1.5] md:justify-self-end">
          Stories from the lab, the salon chair and the launch — Hydra 24n routines, ingredients and
          brand updates.
        </p>
      </section>

      {/* 2. FILTER BAR (dynamic categories from blogsData left, search right) */}
      <section className={WRAP}>
        <div className="flex flex-col gap-4 border-y border-[#e6e6e6] py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categories.map((cat) => {
              const active = currentCategory === cat;
              const count =
                cat === 'All'
                  ? PREDEFINED_BLOGS.length
                  : PREDEFINED_BLOGS.filter((b) => b.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryClick(cat)}
                  aria-pressed={active}
                  className={`${TECH} inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-[12px] font-semibold uppercase tracking-[0.07em] transition-colors ${
                    active
                      ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white'
                      : 'border-[#e6e6e6] bg-white text-[#0b0b0b] hover:border-[#0b0b0b]'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="opacity-65">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6b6b]" />
            <label htmlFor="blog-search" className="sr-only">
              Search articles
            </label>
            <input
              id="blog-search"
              type="search"
              placeholder="Search articles or topics"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 w-full rounded-[10px] border border-[#e6e6e6] bg-white pl-10 pr-4 text-[15px] text-[#0b0b0b] placeholder:text-[#8a8a8a] focus:border-[#0b0b0b] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 3. 3-COLUMN EDITORIAL POSTS GRID (.bgrid) */}
      <section className={`${WRAP} pb-24 pt-10`}>
        {filteredBlogs.length === 0 ? (
          <div className="mx-auto my-12 max-w-md rounded-[10px] border border-[#e6e6e6] bg-white p-12 text-center">
            <p className={`${HEAD} m-0 text-[26px] font-normal uppercase`}>No articles found</p>
            <p className="mt-2.5 text-[15px] text-[#6b6b6b]">
              Try adjusting your search or selecting All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                handleCategoryClick('All');
              }}
              className={`${TECH} mt-6 inline-flex min-h-[48px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b]`}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-[clamp(18px,2.6vw,40px)] gap-y-12 md:grid-cols-3">
            {filteredBlogs.map((article: BlogItem) => (
              <Link
                key={article._id}
                to={`/blog/${article.slug}`}
                className="group flex flex-col text-inherit no-underline"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-[#f3f3f1]">
                  <img
                    loading="lazy"
                    decoding="async"
                    src={article.coverImage}
                    style={{ objectPosition: article.coverPosition }}
                    alt={article.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = '1';
                        img.src = '/images/herosection/launching-dekstop.webp';
                      }
                    }}
                  />
                </div>

                <p className="mb-0 mt-3.5 text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]">
                  {new Date(article.publishedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  · {article.category} · {article.readTime}
                </p>

                <h2
                  className={`${TECH} mb-1.5 mt-2 text-[19px] font-medium leading-[1.3] group-hover:underline`}
                >
                  {article.title}
                </h2>

                <p className="m-0 line-clamp-3 text-[15px] leading-[1.55] text-[#6b6b6b]">
                  {article.excerpt}
                </p>

                {article.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {article.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className={`${TECH} rounded-full border border-[#e6e6e6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#6b6b6b]`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}

        <p className="m-0 pt-14 text-[13px] text-[#6b6b6b]">
          Hydra 24n Journal — Zulynz Beauty Global Pvt Ltd.
        </p>
      </section>
    </div>
  );
};

export default BlogPage;
