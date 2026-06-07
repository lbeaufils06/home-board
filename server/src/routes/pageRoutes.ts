import { Router } from "express";
import {
  getPages,
  postPage,
  putPage,
  removePage,
} from "../controllers/pageController";

const router = Router();

router.get("/", getPages);
router.post("/", postPage);
router.put("/:id", putPage);
router.delete("/:id", removePage);

export default router;