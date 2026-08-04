import mongoose from "mongoose";

// Singleton document — always queried/updated without a filter.
const settingSchema = new mongoose.Schema(
  {
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Setting", settingSchema);
