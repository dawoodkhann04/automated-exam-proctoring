import type { UserDocument } from "../models/User.js";

// Teaches TypeScript that, after requireAuth runs, req.user holds the logged-in user.
declare global {
  namespace Express {
    interface Request {
      user?: UserDocument;
    }
  }
}

export {};
