import mongoose from "mongoose";

const successStorySchema = new mongoose.Schema(
  {
    coupleNames: {
      type: String,
      required: true,
    },
    story: {
      type: String,
      required: true,
    },
    photo: {
      type: String,
      default: "",
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("SuccessStory", successStorySchema);
