import mongoose from "mongoose";

const planSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      enum: ["free", "premium"],
      unique: true,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      default: 0,
    },
    features: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true },
);

export default mongoose.model("Plan", planSchema);
