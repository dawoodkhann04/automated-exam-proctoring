import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "../schemas/auth.schema.js";

/** All routes here start with /api/auth (see app.ts). */
const router = Router();

router.post("/register", validate(registerSchema), auth.register);
router.post("/login", validate(loginSchema), auth.login);

// Everything below needs a valid login token.
router.get("/me", requireAuth, auth.me);
router.patch("/me", requireAuth, validate(updateProfileSchema), auth.updateProfile);
router.post("/change-password", requireAuth, validate(changePasswordSchema), auth.changePassword);
router.post("/logout", requireAuth, auth.logout);

export default router;
