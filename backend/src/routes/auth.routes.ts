import { Router } from "express";
import * as auth from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { rateLimit } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { loginSchema, registerSchema } from "../validators/auth.schema";

// Подбор пароля: 10 попыток за 15 минут на пару «IP + логин». Не просто на IP —
// студенты в сети вуза выходят в интернет с одного адреса
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  key: (req) => `${req.ip}:${String(req.body?.identifier ?? "").trim().toLowerCase()}`,
  message: "Слишком много попыток входа. Подождите 15 минут.",
});

export const authRoutes = Router()
  .post("/register", validate(registerSchema), auth.register)
  .post("/login", loginLimit, validate(loginSchema), auth.login)
  .post("/logout", auth.logout)
  .get("/me", requireAuth, auth.me);
