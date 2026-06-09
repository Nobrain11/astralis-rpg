import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import { fileURLToPath } from "url";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Serve character art and other public static assets
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
app.use("/public", express.static(publicDir));

// Serve Mini App static files in production
const miniAppDist = path.resolve(__dirname, "../../mini-app/dist");
app.use("/mini-app", express.static(miniAppDist));
app.get("/mini-app/{*splat}", (_req, res) => {
  res.sendFile(path.join(miniAppDist, "index.html"));
});

export default app;
