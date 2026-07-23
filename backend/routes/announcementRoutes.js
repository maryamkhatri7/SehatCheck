import express from "express";
import {
  createAnnouncement,
  getAnnouncements,
  deactivateAnnouncement,
} from "../controllers/announcementController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, authorize("admin", "doctor"), getAnnouncements);
router.post("/", protect, authorize("admin"), createAnnouncement);
router.patch("/:id/deactivate", protect, authorize("admin"), deactivateAnnouncement);

export default router;
