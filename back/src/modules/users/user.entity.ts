import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Role } from "./enums/role.enum";

/**
 * Account that signs in to the institutional dashboard. The v1 has no player
 * account, so the gameplate player-profile columns (nickname, firstName,
 * lastName, dateOfBirth) are not part of this table.
 */
@Entity()
// Tenancy key. Unique so invite_link can reference it with a foreign key.
// Postgres allows many nulls under a unique constraint, so accounts that
// have not finished onboarding can coexist.
@Unique("UQ_user_institution_slug", ["institutionSlug"])
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column({
    type: "enum",
    enum: Role,
    default: Role.Institution,
  })
  role!: Role;

  @Column({ default: false })
  isEmailVerified!: boolean;

  @Column({ default: true })
  isActive!: boolean;

  /**
   * False while the account waits for the Bolder to release it, which only
   * happens with REGISTRATION_REQUIRES_APPROVAL on (#382). Login refuses a
   * pending account with a 403 `account_pending_approval`.
   */
  @Column({ default: true })
  isApproved!: boolean;

  @Column({ type: "timestamp", nullable: true })
  lastLoginAt!: Date | null;

  /**
   * Institution identifier used to scope dashboard reads, invite links and
   * game events. Null until onboarding sets it. The back derives it from
   * `institutionName` and never takes it from the client. Unique, so each
   * institution has a single account.
   */
  @Column({ type: "varchar", nullable: true })
  institutionSlug!: string | null;

  /**
   * Display name entered by the institution during onboarding, set together
   * with `institutionSlug` in the same request. Null until then.
   */
  @Column({ type: "varchar", nullable: true })
  institutionName!: string | null;

  /**
   * argon2id hash of the institution password. Null until a password is set.
   * Never select this column into an API response.
   */
  @Column({ type: "varchar", nullable: true, select: false })
  passwordHash!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
