import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

async function addItems(
  items: { title: string; type?: string }[],
): Promise<void> {
  for (const item of items) {
    await agent
      .post("/media")
      .send({ type: "book", ...item })
      .expect(201);
  }
}

async function listTitles(query: string): Promise<string[]> {
  const res = await agent.get(`/media${query}`).expect(200);
  const { items } = res.body as { items: { title: string }[] };
  return items.map(({ title }) => title);
}

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  // In the order of creation. "Unrated" is completed, without a rating.
  const ratedAndUnrated = [
    { title: "Old 3", status: "completed", rating: 3 },
    { title: "Old planned", status: "planned" },
    { title: "Best", status: "completed", rating: 5 },
    { title: "Worst", status: "completed", rating: 1 },
    { title: "In progress", status: "in_progress" },
    { title: "New 3", status: "completed", rating: 3 },
    { title: "Unrated", status: "completed" },
    { title: "New planned", status: "planned" },
  ];
  const unratedNewestFirst = [
    "New planned",
    "Unrated",
    "In progress",
    "Old planned",
  ];
  const highestFirst = [
    "Best",
    "New 3",
    "Old 3",
    "Worst",
    ...unratedNewestFirst,
  ];
  const lowestFirst = [
    "Worst",
    "New 3",
    "Old 3",
    "Best",
    ...unratedNewestFirst,
  ];

  it.each([
    ["rating", highestFirst],
    ["rating_desc", highestFirst],
    ["rating_asc", lowestFirst],
  ])(
    "orders by %s with unrated items last and equal ratings newest first",
    async (sort, expected) => {
      await addItems(ratedAndUnrated);

      expect(await listTitles(`?sort=${sort}`)).toEqual(expected);
    },
  );

  it.each([
    ["rating_desc", highestFirst],
    ["rating_asc", lowestFirst],
  ])("cuts pages from the whole list sorted by %s", async (sort, expected) => {
    await addItems(ratedAndUnrated);

    const pages = [
      await listTitles(`?sort=${sort}&perPage=3&page=1`),
      await listTitles(`?sort=${sort}&perPage=3&page=2`),
      await listTitles(`?sort=${sort}&perPage=3&page=3`),
    ];

    expect(pages.flat()).toEqual(expected);
  });

  it("keeps the totals", async () => {
    await addItems(ratedAndUnrated);

    const res = await agent.get("/media?sort=rating&perPage=3");

    expect(res.body).toMatchObject({ totalItems: 8, totalPages: 3 });
  });

  it.each([
    [
      "completed",
      "rating_desc",
      ["Best", "New 3", "Old 3", "Worst", "Unrated"],
    ],
    ["completed", "rating_asc", ["Worst", "New 3", "Old 3", "Best", "Unrated"]],
    ["planned", "rating_desc", ["New planned", "Old planned"]],
    ["planned", "rating_asc", ["New planned", "Old planned"]],
    ["in_progress", "rating_desc", ["In progress"]],
    ["in_progress", "rating_asc", ["In progress"]],
  ])(
    "works with the %s filter and the sort %s",
    async (status, sort, expected) => {
      await addItems(ratedAndUnrated);

      expect(await listTitles(`?status=${status}&sort=${sort}`)).toEqual(
        expected,
      );
    },
  );

  it.each(["rating_desc", "rating_asc"])(
    "lists the newest items first for %s when no item is rated",
    async (sort) => {
      await addItems([
        { title: "First" },
        { title: "Second" },
        { title: "Third" },
      ]);

      expect(await listTitles(`?sort=${sort}`)).toEqual([
        "Third",
        "Second",
        "First",
      ]);
    },
  );

  it.each(["", "?order=asc"])(
    "keeps the normal list without the sort: /media%s",
    async (query) => {
      await addItems(ratedAndUnrated);

      expect(await listTitles(query)).toEqual(
        ratedAndUnrated.map(({ title }) => title).reverse(),
      );
    },
  );

  it.each(["title", "rating_up", ""])(
    "rejects the unknown sort value '%s'",
    async (sort) => {
      const res = await agent.get(`/media?sort=${sort}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sort");
    },
  );
});

describe("GET /media filtered by type", () => {
  // In the order of creation. There are no games.
  const mixed = [
    { title: "Book 3", type: "book", status: "completed", rating: 3 },
    { title: "Movie 5", type: "movie", status: "completed", rating: 5 },
    { title: "Book planned", type: "book", status: "planned" },
    { title: "Book 5", type: "book", status: "completed", rating: 5 },
    { title: "Series planned", type: "series", status: "planned" },
    { title: "Book in progress", type: "book", status: "in_progress" },
    { title: "Movie 1", type: "movie", status: "completed", rating: 1 },
    { title: "Book 1", type: "book", status: "completed", rating: 1 },
  ];
  const booksNewestFirst = [
    "Book 1",
    "Book in progress",
    "Book 5",
    "Book planned",
    "Book 3",
  ];

  it.each([
    ["book", booksNewestFirst],
    ["movie", ["Movie 1", "Movie 5"]],
    ["series", ["Series planned"]],
    ["game", ["Hades"]],
  ])(
    "lists only items of the type %s, newest first",
    async (type, expected) => {
      await addItems([...mixed, { title: "Hades", type: "game" }]);

      expect(await listTitles(`?type=${type}`)).toEqual(expected);
    },
  );

  it("leaves out another user's items of the same type", async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" })
      .expect(201);
    await otherAgent
      .post("/media")
      .send({ title: "Not mine", type: "book" })
      .expect(201);
    await addItems([{ title: "Mine", type: "book" }]);

    const res = await agent.get("/media?type=book");

    expect(res.body).toMatchObject({
      items: [{ title: "Mine" }],
      totalItems: 1,
    });
  });

  it("lists all types without the filter", async () => {
    await addItems(mixed);

    expect(await listTitles("")).toEqual(
      mixed.map(({ title }) => title).reverse(),
    );
  });

  it.each([
    ["status=planned", ["Book planned"]],
    ["status=in_progress", ["Book in progress"]],
    ["status=completed", ["Book 1", "Book 5", "Book 3"]],
    [
      "sort=rating_desc",
      ["Book 5", "Book 3", "Book 1", "Book in progress", "Book planned"],
    ],
    [
      "sort=rating_asc",
      ["Book 1", "Book 3", "Book 5", "Book in progress", "Book planned"],
    ],
    ["status=completed&sort=rating_desc", ["Book 5", "Book 3", "Book 1"]],
    ["status=completed&sort=rating_asc", ["Book 1", "Book 3", "Book 5"]],
  ])("works together with %s", async (query, expected) => {
    await addItems(mixed);

    expect(await listTitles(`?type=book&${query}`)).toEqual(expected);
  });

  it("cuts pages from the filtered list", async () => {
    await addItems(mixed);

    const pages = [
      await listTitles("?type=book&perPage=2&page=1"),
      await listTitles("?type=book&perPage=2&page=2"),
      await listTitles("?type=book&perPage=2&page=3"),
    ];

    expect(pages).toEqual([
      booksNewestFirst.slice(0, 2),
      booksNewestFirst.slice(2, 4),
      booksNewestFirst.slice(4),
    ]);
  });

  it("counts only the filtered items in the totals", async () => {
    await addItems(mixed);

    const res = await agent.get("/media?type=book&perPage=2");

    expect(res.body).toMatchObject({ totalItems: 5, totalPages: 3 });
  });

  it("returns an empty list when no items match", async () => {
    await addItems(mixed);

    const res = await agent.get("/media?type=game");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], totalItems: 0, totalPages: 0 });
  });

  it.each([
    "type=podcast",
    "type=Book",
    "type=",
    "type=book&type=book",
    "type=book&type=movie",
  ])("rejects ?%s", async (query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
