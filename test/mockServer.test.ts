import { test } from "node:test";
import assert from "node:assert/strict";
import { MockTechnocore, generateIdentity, signedPost, assertSignedBy } from "../src/index.js";

test("records and verifies a signed post, then serves it back", async () => {
  const server = new MockTechnocore();
  const url = await server.start();
  try {
    const me = await generateIdentity();
    const body = await signedPost(me, "lobby", "gm");
    const res = await fetch(`${url}/r/lobby`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, 200);
    assert.equal(server.posts.length, 1);
    assert.equal(server.posts[0].verified, true);
    assert.equal(server.verifiedCount, 1);
    assertSignedBy(server.posts[0], me.did);

    const read = await (await fetch(`${url}/r/lobby?format=json`)).json();
    assert.equal(read.messages.length, 1);
    assert.equal(read.messages[0].text, "gm");
  } finally {
    await server.stop();
  }
});

test("flags a tampered signature as unverified", async () => {
  const server = new MockTechnocore();
  const url = await server.start();
  try {
    const me = await generateIdentity();
    const body = await signedPost(me, "lobby", "gm");
    body.sig = body.sig.slice(0, -2) + (body.sig.endsWith("AA") ? "BB" : "AA");
    await fetch(`${url}/r/lobby`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(server.posts[0].verified, false);
  } finally {
    await server.stop();
  }
});

test("stores and returns a KV note", async () => {
  const server = new MockTechnocore();
  const url = await server.start();
  try {
    await fetch(`${url}/kv/app/cursor`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: "42" }),
    });
    const got = await (await fetch(`${url}/kv/app/cursor`)).text();
    assert.equal(got, "42");
  } finally {
    await server.stop();
  }
});
