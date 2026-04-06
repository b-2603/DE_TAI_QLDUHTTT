import mongoose from "../db.js";

const errorCatalogSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium"
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    },
    description: { type: String, default: null, trim: true },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now }
  },
  { collection: "error_catalog" }
);

export default mongoose.models.ErrorCatalog || mongoose.model("ErrorCatalog", errorCatalogSchema);
