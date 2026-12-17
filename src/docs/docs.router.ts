import { readFile } from "node:fs/promises";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";

const DESCRIPTION_FILE = new URL("../../docs/openapi.yaml", import.meta.url);

export const docsRouter = Router();

// Read on each request, so that a missing file breaks only the documentation.
docsRouter.get("/openapi.yaml", async (_req, res) => {
  const description = await readFile(DESCRIPTION_FILE, "utf8");
  res.type("yaml").send(description);
});

docsRouter.use(
  "/",
  swaggerUi.serve,
  swaggerUi.setup(undefined, {
    swaggerUrl: "/docs/openapi.yaml",
    // Null turns off the online validator, which receives the description URL.
    swaggerOptions: { validatorUrl: null },
  }),
);
