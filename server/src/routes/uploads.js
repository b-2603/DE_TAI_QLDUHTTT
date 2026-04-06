import express from "express";
import fs from "fs";
import path from "path";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

function ensureUploadsDir() {
  const dir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

router.post("/base64", requireAuth, requireRole(["student"]), async (req, res) => {
  const { filename, data } = req.body || {};
  if (!filename || !data) {
    return res.status(400).json({ message: "Thiếu dữ liệu tệp" });
  }

  const safeName = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
  const matches = String(data).match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
  const base64 = matches ? matches[2] : data;
  const buffer = Buffer.from(base64, "base64");
  const dir = ensureUploadsDir();
  const storedName = `${Date.now()}_${safeName}`;
  const filePath = path.join(dir, storedName);
  fs.writeFileSync(filePath, buffer);

  const host = req.get("host");
  const base = req.protocol && host ? `${req.protocol}://${host}` : "";
  res.json({ url: `${base}/uploads/${storedName}` });
});

export default router;
