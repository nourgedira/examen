
import { Router } from "express";

const router = Router();

router.post("/ask", (req, res) => {
  console.log("POST /api/chat/ask détecté");

  res.status(200).json({
    success: true,
    message: "Route Chat accessible"
  });
});

router.get("/history", (req, res) => {
  res.json({ conversations: [] });
});

export default router;
