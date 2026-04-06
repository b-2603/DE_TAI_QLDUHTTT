import express from "express";
import cors from "cors";
import "dotenv/config";
import { connectDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import courseRoutes from "./routes/courses.js";
import classRoutes from "./routes/classes.js";
import enrollmentRoutes from "./routes/enrollments.js";
import assignmentRoutes from "./routes/assignments.js";
import submissionRoutes from "./routes/submissions.js";
import discussionRoutes from "./routes/discussions.js";
import examRoutes from "./routes/exams.js";
import lessonRoutes from "./routes/lessons.js";
import notificationRoutes from "./routes/notifications.js";
import reportRoutes from "./routes/reports.js";
import userRoutes from "./routes/users.js";
import errorCatalogRoutes from "./routes/errorCatalog.js";
import systemMonitorRoutes from "./routes/systemMonitor.js";
import securitySettingsRoutes from "./routes/securitySettings.js";
import teachingRegistrationsRoutes from "./routes/teachingRegistrations.js";
import uploadRoutes from "./routes/uploads.js";
import curriculumRoutes from "./routes/curriculums.js";
import path from "path";

const app = express();

app.disable("x-powered-by");
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/", (req, res) => {
  res.json({ message: "API LMS đang chạy" });
});

app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/discussions", discussionRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/users", userRoutes);
app.use("/api/error-catalog", errorCatalogRoutes);
app.use("/api/system-monitor", systemMonitorRoutes);
app.use("/api/security-settings", securitySettingsRoutes);
app.use("/api/teaching-registrations", teachingRegistrationsRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/curriculums", curriculumRoutes);

if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(process.cwd(), "client", "dist");
  app.use(
    express.static(clientDist, {
      index: false,
      maxAge: "1y",
      etag: true
    })
  );
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

const port = Number(process.env.PORT || 4000);

connectDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`API đang lắng nghe tại http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error("Không thể kết nối MongoDB:", err.message || err);
    process.exit(1);
  });
