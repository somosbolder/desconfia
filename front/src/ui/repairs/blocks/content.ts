/**
 * The text of a block terminal. RepairHost opens a terminal only with its
 * text, so a missing one is a bug, and the error boundary closes the
 * terminal.
 */
export function blockContent<T>(content: T | undefined, kind: string): T {
  if (content === undefined) {
    throw new Error(`The level has no content for the ${kind} terminal`);
  }
  return content;
}

/** Whether the terminal's JSON has an entry for the piece. */
export function hasPiece(pieces: object, pieceId: string): boolean {
  return Object.hasOwn(pieces, pieceId);
}
