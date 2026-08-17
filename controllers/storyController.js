import SuccessStory from "../models/SuccessStory.js";

export const getPublishedStories = async (req, res) => {
  try {
    const stories = await SuccessStory.find({ isPublished: true }).sort({
      createdAt: -1,
    });
    res.json(stories);
  } catch (err) {
    console.error("FETCH PUBLIC STORIES ERROR:", err);
    res.status(500).json({ message: "Failed to load success stories" });
  }
};
