import { Router } from "express";
import {
  getLinks,
  postLinkIcon,
  postLink,
  putLink,
  removeLinkIcon,
  removeLink,
} from "../controllers/linkController";
import express from "express";

const router = Router();

router.get("/", getLinks);
router.post("/", postLink);
router.post(
  "/:id/icon",
  express.raw({ type: "image/*", limit: "2mb" }),
  postLinkIcon,
);
router.delete("/:id/icon", removeLinkIcon);
router.put("/:id", putLink);
router.delete("/:id", removeLink);

export default router;
