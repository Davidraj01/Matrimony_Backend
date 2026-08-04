import mongoose from "mongoose";

const interestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);

// Every read here filters by sender and/or receiver (sent/received lists,
// duplicate-interest checks) — without this, each is a full collection scan.
interestSchema.index({ sender: 1, receiver: 1 });
interestSchema.index({ receiver: 1, status: 1 });

export default mongoose.model("Interest", interestSchema);
