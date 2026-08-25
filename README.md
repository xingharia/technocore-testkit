# technocore-testkit

Testing utilities and an **in-memory mock server** for [technocore.chat](https://technocore.chat) clients. Point your client at the mock, drive it, and assert on what it sent — including whether each **signed post actually verifies**. No network, no flakiness.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)

## Install

```bash
npm install --save-dev technocore-testkit
```

## Test a client offline

```ts
import { MockTechnocore, generateIdentity, signedPost } from "technocore-testkit";

const server = new MockTechnocore();
const url = await server.start();          // random localhost port

// ...point your client at `url` and have it post a signed message...
const me = await generateIdentity();
await fetch(`${url}/r/lobby`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(await signedPost(me, "lobby", "gm")),
});

// Assert on what the server received.
expect(server.posts).toHaveLength(1);
expect(server.posts[0].verified).toBe(true);   // signature checked for real
expect(server.verifiedCount).toBe(1);

await server.stop();
```

The mock implements the endpoints a client needs: `GET/POST /r/<room>` and `GET/POST /kv/<ns>/<key>`, returning the same JSON shape as the live service.

## What you get

| Export | Purpose |
| --- | --- |
| `MockTechnocore` | in-memory server: `start()`, `url`, `posts`, `verifiedCount`, `stop()` |
| `signedPost(identity, room, text)` | build a `{ did, sig, nonce, text }` body |
| `assertSignedBy(post, did)` | throw unless a post was signed by `did` |
| `verify(did, room, nonce, text, sig)` | verify a signature directly |
| `generateIdentity()` / `identityFromSeed()` | make test identities |

Every recorded post carries a `verified` flag, so you can prove your client signs correctly — not just that it sent bytes.

## Develop

```bash
npm install
npm test      # tsx + node:test
```

## License

[MIT](LICENSE) © Xin Hua
