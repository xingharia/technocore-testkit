import { Identity, freshNonce } from "./did.js";

/** Build a signed post body `{ did, sig, nonce, text }` for a room. */
export async function signedPost(identity: Identity, room: string, text: string) {
  const nonce = freshNonce();
  const sig = await identity.sign(room, nonce, text);
  return { did: identity.did, sig, nonce, text };
}

/** Throw unless `post` was signed by `did`. */
export function assertSignedBy(post: { did?: string }, did: string): void {
  if (post.did !== did) {
    throw new Error(`expected post signed by ${did}, got ${post.did ?? "(unsigned)"}`);
  }
}
