// controllers/controlAdminStories.js
import SuccessStory from "../models/SuccessStory.js";

export const fetchStories = async (req, res) => {
  try {
    const stories = await SuccessStory.find().sort({ createdAt: -1 });
    res.json(stories);
  } catch (err) {
    console.error("FETCH STORIES ERROR:", err);
    res.status(500).json({ message: "Failed to load success stories" });
  }
};

export const createStory = async (req, res) => {
  try {
    const { coupleNames, story, isPublished } = req.body;
    if (!coupleNames || !story) {
      return res.status(400).json({ message: "coupleNames and story are required" });
    }

    const photo = req.file ? `/${req.file.path.replace(/\\/g, "/")}` : "";

    const created = await SuccessStory.create({
      coupleNames,
      story,
      photo,
      isPublished: isPublished !== "false",
    });

    res.json(created);
  } catch (err) {
    console.error("CREATE STORY ERROR:", err);
    res.status(500).json({ message: "Failed to create success story" });
  }
};

export const updateStory = async (req, res) => {
  try {
    const updates = {};
    for (const key of ["coupleNames", "story", "isPublished"]) {
      if (key in req.body) updates[key] = req.body[key];
    }
    if (req.file) updates.photo = `/${req.file.path.replace(/\\/g, "/")}`;
    if ("isPublished" in updates) updates.isPublished = updates.isPublished !== "false";

    const story = await SuccessStory.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    if (!story) return res.status(404).json({ message: "Story not found" });

    res.json(story);
  } catch (err) {
    console.error("UPDATE STORY ERROR:", err);
    res.status(500).json({ message: "Failed to update success story" });
  }
};

export const removeStory = async (req, res) => {
  try {
    const story = await SuccessStory.findByIdAndDelete(req.params.id);
    if (!story) return res.status(404).json({ message: "Story not found" });
    res.json({ message: "Story deleted" });
  } catch (err) {
    console.error("DELETE STORY ERROR:", err);
    res.status(500).json({ message: "Failed to delete success story" });
  }
};
