import Blog from "../models/Blog.js";

export const getPublishedBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({ status: "published" })
      .select("-body")
      .sort({ createdAt: -1 });
    res.json(blogs);
  } catch (err) {
    console.error("FETCH PUBLIC BLOGS ERROR:", err);
    res.status(500).json({ message: "Failed to load blogs" });
  }
};

export const getBlogBySlug = async (req, res) => {
  try {
    const blog = await Blog.findOne({
      slug: req.params.slug,
      status: "published",
    });
    if (!blog) return res.status(404).json({ message: "Blog not found" });
    res.json(blog);
  } catch (err) {
    console.error("FETCH PUBLIC BLOG ERROR:", err);
    res.status(500).json({ message: "Failed to load blog" });
  }
};
