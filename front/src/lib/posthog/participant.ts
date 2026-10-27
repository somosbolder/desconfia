// Interview sessions: `/game?participante=P03` identifies the PostHog person
// as P03, so the events and the session replay of that participant are found
// by the id the researchers use in their notes.

const PARAM = "participante";

// Pseudonymous ids only, like P03. An email or a full name is ignored.
const VALID_ID = /^[A-Za-z0-9_-]{1,32}$/;

/** The participant id from the page query, or null without a valid one. */
export function parseParticipantId(search: string): string | null {
  const raw = new URLSearchParams(search).get(PARAM)?.trim();
  return raw && VALID_ID.test(raw) ? raw : null;
}

interface IdentifiableClient {
  get_distinct_id(): string;
  identify(id: string): void;
  reset(): void;
}

/**
 * Identifies the participant the page query names. One browser serves
 * several participants in a row, so a different person in the browser is
 * reset first, and the next participant starts on a clean id and session.
 */
export function identifyParticipant(
  client: IdentifiableClient,
  search: string,
): string | null {
  const participantId = parseParticipantId(search);
  if (!participantId) return null;
  if (client.get_distinct_id() !== participantId) {
    client.reset();
    client.identify(participantId);
  }
  return participantId;
}
