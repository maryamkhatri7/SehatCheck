import Announcement from "../models/Announcement.js";
import { asyncHandler } from "../middleware/errorHandler.js";

// @desc Create a new announcement (admin only)
// @route POST /api/announcements
export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) {
    res.statusCode = 400;
    throw new Error("title and message are required");
  }

  const announcement = await Announcement.create({
    title,
    message,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, data: announcement });
});

// @desc List active announcements (visible to doctors and admin)
// @route GET /api/announcements
export const getAnnouncements = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find({ isActive: true })
    .populate("createdBy", "name")
    .sort({ createdAt: -1 })
    .limit(20);
  res.status(200).json({ success: true, data: announcements });
});

// @desc Deactivate (soft-delete) an announcement
// @route PATCH /api/announcements/:id/deactivate
export const deactivateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!announcement) {
    res.statusCode = 404;
    throw new Error("Announcement not found");
  }
  res.status(200).json({ success: true, data: announcement });
});
