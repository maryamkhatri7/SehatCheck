import express from "express";
import { listLibrary, getLibraryDetail } from "../controllers/illnessLibraryController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/", listLibrary);
router.get("/:name", getLibraryDetail);

export default router;
