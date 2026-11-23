import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";

/**
 * One row per gameplay event sent by the client.
 *
 * `eventId` is generated on the client and is unique, so a resent event is
 * stored once. Ingestion inserts with ON CONFLICT ("eventId") DO NOTHING.
 *
 * The back resolves attribution from the player's first-touch cookies and
 * checks the pair against `invite_link`. `institutionSlug` and `groupSlug`
 * are copied onto the event, so the dashboard filters by institution without
 * a join and keeps history when a link is deleted. An event without an
 * invite link has both columns null.
 *
 * Shape and constraint names follow AdaptGameEventForDashboard.
 */
@Entity()
@Unique("UQ_game_event_event_id", ["eventId"])
@Index("IDX_game_event_institution_slug_timestamp", [
  "institutionSlug",
  "timestamp",
])
@Index("IDX_game_event_timestamp_type", ["timestamp", "type"])
@Check(
  "CHK_game_event_attribution",
  `("institutionSlug" IS NULL) = ("groupSlug" IS NULL)`,
)
export class GameEvent {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  /** Client-generated id. Unique, so a resent event is counted once. */
  @Column({ type: "uuid" })
  eventId!: string;

  /**
   * Anonymous player id from the `gp_distinct_id` cookie. Required: an event
   * without a player would count as a session but never as a player.
   */
  @Column({ type: "varchar" })
  userId!: string;

  @Column({ type: "varchar" })
  sessionId!: string;

  /**
   * Event name. A varchar instead of a Postgres enum, so a new event type
   * does not need a migration. Ingestion validates the allowed names.
   */
  @Column({ type: "varchar" })
  type!: string;

  /** Version of the event payload contract. */
  @Column({ type: "int" })
  schemaVersion!: number;

  /** Version of the game content the player saw when the event fired. */
  @Column({ type: "varchar" })
  contentVersion!: string;

  @Column({ type: "varchar", nullable: true })
  institutionSlug!: string | null;

  @Column({ type: "varchar", nullable: true })
  groupSlug!: string | null;

  @Column({ type: "jsonb", default: {} })
  metadata!: Record<string, unknown>;

  /** Client time when the event fired. */
  @Column({ type: "timestamptz" })
  timestamp!: Date;

  /** Server time when the event was stored. */
  @CreateDateColumn()
  createdAt!: Date;
}
