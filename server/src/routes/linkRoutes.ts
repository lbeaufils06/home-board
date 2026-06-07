import { Router } from "express";
import {
  getLinks,
  postLink,
  putLink,
  removeLink,
} from "../controllers/linkController";

const router = Router();

router.get("/", getLinks);
router.post("/", postLink);
router.put("/:id", putLink);
router.delete("/:id", removeLink);

export default router;
