export { MockTechnocore } from "./mockServer.js";
export type { RecordedPost } from "./mockServer.js";
export { signedPost, assertSignedBy } from "./helpers.js";
export {
  generateIdentity,
  identityFromSeed,
  verify,
  encodeDid,
  decodeDid,
  freshNonce,
} from "./did.js";
export type { Identity } from "./did.js";
