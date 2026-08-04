import mongoose from "mongoose";

const profileViewSchema = new mongoose.Schema(
  {
    viewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    viewed: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

// getProfileById's findOneAndUpdate upsert matches on this exact pair.
profileViewSchema.index({ viewer: 1, viewed: 1 });

export default mongoose.model("ProfileView", profileViewSchema);
