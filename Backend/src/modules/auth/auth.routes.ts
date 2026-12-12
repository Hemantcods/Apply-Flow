import express from "express";
import { authenticate } from "../../middleware/auth";
import { Login, Logout, Me } from "./auth.controller";

const router = express.Router();

router.post("/login", Login);
router.get("/me", authenticate, Me);
router.post("/logout", Logout);

export default router;
