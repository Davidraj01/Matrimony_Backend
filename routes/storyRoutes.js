import express from "express";
import { getPublishedStories } from "../controllers/storyController.js";

const router = express.Router();

router.get("/", getPublishedStories);

export default router;
