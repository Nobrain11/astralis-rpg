import { Router, type IRouter } from "express";
import healthRouter from "./health";
import botWebhookRouter from "./bot-webhook";
import gameApiRouter from "./game-api";

const router: IRouter = Router();

router.use(healthRouter);
router.use(botWebhookRouter);
router.use(gameApiRouter);

export default router;
