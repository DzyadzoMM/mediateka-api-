import { readFileSync } from "node:fs";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { z } from "zod";
import { app } from "../app.ts";

const HTTP_METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
];

const descriptionSchema = z.object({
  openapi: z.string().regex(/^3\.1\.\d+$/),
  paths: z.record(z.string(), z.record(z.string(), z.unknown())),
});

// `listRoutes` exists in router 2.3, but @types/express does not have it yet.
type ListedRoute = {
  path: string | RegExp;
  methods: string[] | undefined;
  router: RouteSource | undefined;
};
type RouteSource = { listRoutes(): ListedRoute[] };

function codeEndpoints(source: RouteSource, prefix = ""): string[] {
  return source.listRoutes().flatMap(({ path, methods, router }) => {
    const fullPath = `${prefix}${String(path)}`;
    // The documentation does not describe itself.
    if (fullPath === "/docs") {
      return [];
    }
    if (router !== undefined) {
      return codeEndpoints(router, fullPath);
    }
    const openApiPath = fullPath
      .replace(/(?<=.)\/$/, "")
      .replace(/:(\w+)/g, "{$1}");
    return (
      (methods ?? [])
        .map((method) => method.toUpperCase())
        // Express adds HEAD to every GET route.
        .filter((method) => method !== "HEAD")
        .map((method) => `${method} ${openApiPath}`)
    );
  });
}

function describedEndpoints(): string[] {
  const file = new URL("../../docs/openapi.yaml", import.meta.url);
  const { paths } = descriptionSchema.parse(parse(readFileSync(file, "utf8")));
  return Object.entries(paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((key) => HTTP_METHODS.includes(key))
      .map((method) => `${method.toUpperCase()} ${path}`),
  );
}

describe("docs/openapi.yaml", () => {
  it("describes the same endpoints as the code", () => {
    const inCode = codeEndpoints(app.router as unknown as RouteSource);

    expect(inCode).not.toEqual([]);
    expect(describedEndpoints().sort()).toEqual(inCode.sort());
  });
});

describe("GET /docs", () => {
  it("shows the Swagger UI page without a session", async () => {
    const res = await request(app).get("/docs/");

    expect(res.status).toBe(200);
    expect(res.text).toContain("swagger-ui-bundle.js");
  });

  it("returns the description without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.text).toMatch(/^openapi: 3\.1\./);
  });

  it("redirects the address without a slash to the page", async () => {
    const res = await request(app).get("/docs");

    expect(res.status).toBe(301);
    expect(res.headers.location).toBe("/docs/");
  });

  it("serves the files of the page", async () => {
    for (const file of ["swagger-ui.css", "swagger-ui-bundle.js"]) {
      const res = await request(app).get(`/docs/${file}`);

      expect(res.status).toBe(200);
    }
    const init = await request(app).get("/docs/swagger-ui-init.js");
    expect(init.text).toContain("/docs/openapi.yaml");
  });

  it("redirects the stock Swagger UI page to the page of this API", async () => {
    const res = await request(app).get("/docs/index.html");

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/docs/");
  });

  it.each([
    ["GET", "/docs/swagger-initializer.js"],
    ["GET", "/docs/openapi.yml"],
    ["POST", "/docs/openapi.yaml"],
    ["POST", "/docs/"],
  ] as const)("returns the JSON 404 for %s %s", async (method, path) => {
    const agent = request(app);
    const res = await (method === "GET" ? agent.get(path) : agent.post(path));

    expect(res.status).toBe(404);
    expect(res.type).toBe("application/json");
  });
});
