import Blog from "../models/Blog.js";

// /plans is left out on purpose: it's still behind login on the client, so
// crawlers would just be redirected to /login. "/" is now a real public
// landing page (see src/pages/Landing.jsx) and gets the top priority.
const STATIC_PAGES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/register", changefreq: "monthly", priority: "0.9" },
  { path: "/blog", changefreq: "weekly", priority: "0.8" },
  { path: "/success-stories", changefreq: "weekly", priority: "0.7" },
  { path: "/about-us", changefreq: "monthly", priority: "0.7" },
  { path: "/contact-us", changefreq: "monthly", priority: "0.6" },
  { path: "/help-center", changefreq: "monthly", priority: "0.5" },
  { path: "/login", changefreq: "monthly", priority: "0.4" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms-conditions", changefreq: "yearly", priority: "0.3" },
  { path: "/refund-policy", changefreq: "yearly", priority: "0.3" },
];

const escapeXml = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const urlEntry = ({ loc, lastmod, changefreq, priority }) =>
  [
    "  <url>",
    `    <loc>${escapeXml(loc)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    "  </url>",
  ]
    .filter(Boolean)
    .join("\n");

export const getSitemap = async (req, res) => {
  try {
    // Read at request time: ES imports are hoisted above dotenv.config().
    const SITE_URL = (process.env.SITE_URL || "https://www.royalmatrimony.org").replace(/\/+$/, "");

    const blogs = await Blog.find({ status: "published" })
      .select("slug updatedAt")
      .sort({ updatedAt: -1 })
      .lean();

    const newestBlogDate = blogs[0]?.updatedAt?.toISOString().slice(0, 10);

    const entries = [
      ...STATIC_PAGES.map((p) => ({
        loc: `${SITE_URL}${p.path}`,
        lastmod: p.path === "/blog" ? newestBlogDate : undefined,
        changefreq: p.changefreq,
        priority: p.priority,
      })),
      ...blogs.map((b) => ({
        loc: `${SITE_URL}/blog/${b.slug}`,
        lastmod: b.updatedAt.toISOString().slice(0, 10),
        changefreq: "monthly",
        priority: "0.6",
      })),
    ];

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      entries.map(urlEntry).join("\n") +
      `\n</urlset>\n`;

    res.set("Content-Type", "application/xml; charset=utf-8");
    // Short cache: a newly published post shows up within minutes, while
    // repeated crawler hits don't each cost a DB query.
    res.set("Cache-Control", "public, max-age=300, s-maxage=300");
    res.send(xml);
  } catch (err) {
    console.error("SITEMAP ERROR:", err);
    res.status(500).send("Failed to generate sitemap");
  }
};
