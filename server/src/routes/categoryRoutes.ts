import { Router } from "express";
import {
  getCategories,
  postCategory,
  putCategory,
  removeCategory,
} from "../controllers/categoryController";

const router = Router();

router.get("/", getCategories);
router.post("/", postCategory);
router.put("/:id", putCategory);
router.delete("/:id", removeCategory);

export default router;
