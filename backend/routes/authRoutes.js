import express from "express";
import { signup, login, refresh, getMe } from "../controllers/authController.js";
import { validate } from "../middleware/validate.js";
import { signupSchema, loginSchema } from "../utils/schemas.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/signup", validate(signupSchema), signup);
router.post("/login", validate(loginSchema), login);
router.post("/refresh", refresh);
router.get("/me", protect, getMe);

export default router;
