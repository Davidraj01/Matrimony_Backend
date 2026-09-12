// controllers/controlAdminBlogs.js
import sanitizeHtml from "sanitize-html";
import Blog from "../models/Blog.js";

// Mirrors what the admin TipTap editor (src/components/admin/RichTextEditor.jsx
// in the client) can actually produce. Sanitizing here too — not just in the
// browser — means a stored post stays safe even if it was written by
// something other than that editor (a direct API call, a future import, etc).
const sanitizeBody = (html) =>
  sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "strong", "b", "em", "i", "u", "a",
      "h2", "h3", "h4", "ul", "ol", "li", "blockquote",
      "code", "pre", "hr",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
  });

const slugify = (title) =>
  title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const uniqueSlug = async (title) => {
  const base = slugify(title) || "post";
  let slug = base;
  let i = 1;
  while (await Blog.exists({ slug })) {
    slug = `${base}-${i++}`;
  }
  return slug;
};

const parseTags = (tags) => {
  if (Array.isArray(tags)) return tags;
  if (typeof tags === "string") {
    return tags.split(",").map((t) => t.trim()).filter(Boolean);
  }
  return [];
};

export const fetchBlogs = async (req, res) => {
  try {
    const { status = "" } = req.query;
    const query = {};
    if (status) query.status = status;

    const blogs = await Blog.find(query).sort({ createdAt: -1 });
    res.json(blogs);
  } catch (err) {
    console.error("FETCH BLOGS ERROR:", err);
    res.status(500).json({ message: "Failed to load blogs" });
  }
};

export const createBlog = async (req, res) => {
  try {
    const { title, body, tags, status } = req.body;
    if (!title || !body) {
      return res.status(400).json({ message: "title and body are required" });
    }

    const slug = await uniqueSlug(title);
    const coverImage = req.file ? `/${req.file.path.replace(/\\/g, "/")}` : "";

    const blog = await Blog.create({
      title,
      slug,
      body: sanitizeBody(body),
      coverImage,
      tags: parseTags(tags),
      status: status === "published" ? "published" : "draft",
      author: req.user._id,
    });

    res.json(blog);
  } catch (err) {
    console.error("CREATE BLOG ERROR:", err);
    res.status(500).json({ message: "Failed to create blog" });
  }
};

export const updateBlog = async (req, res) => {
  try {
    const updates = {};
    const { title, body, tags, status } = req.body;

    if (title) {
      updates.title = title;
    }
    if (body) updates.body = sanitizeBody(body);
    if (tags !== undefined) updates.tags = parseTags(tags);
    if (status && ["draft", "published"].includes(status)) updates.status = status;
    if (req.file) updates.coverImage = `/${req.file.path.replace(/\\/g, "/")}`;

    const blog = await Blog.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    res.json(blog);
  } catch (err) {
    console.error("UPDATE BLOG ERROR:", err);
    res.status(500).json({ message: "Failed to update blog" });
  }
};

export const removeBlog = async (req, res) => {
  try {
    const blog = await Blog.findByIdAndDelete(req.params.id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });
    res.json({ message: "Blog deleted" });
  } catch (err) {
    console.error("DELETE BLOG ERROR:", err);
    res.status(500).json({ message: "Failed to delete blog" });
  }
};
