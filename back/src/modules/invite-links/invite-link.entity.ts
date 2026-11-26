import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { User } from "../users/user.entity";

/**
 * An invite link an institution shares with one group, such as a team or an
 * event. The link carries the institution slug and the group slug, and the
 * back checks the pair against this table before attributing an event.
 *
 * The table comes from the gameplate migrations and is renamed by the
 * migration 1794870000000. Constraint names follow the migrations.
 */
@Entity()
@Unique("UQ_invite_link_institution_slug_group_slug", [
  "institutionSlug",
  "groupSlug",
])
export class InviteLink {
  @PrimaryGeneratedColumn("uuid", {
    primaryKeyConstraintName: "PK_invite_link_id",
  })
  id!: string;

  @Column({ type: "varchar" })
  institutionSlug!: string;

  /**
   * The institution account that owns the link. Deleting the account deletes
   * its links. Events keep their copied slugs. Changing a slug that has links
   * is blocked, so links and past events never disagree on the slug.
   */
  @ManyToOne(() => User, { onDelete: "CASCADE", nullable: false })
  @JoinColumn({
    name: "institutionSlug",
    referencedColumnName: "institutionSlug",
    foreignKeyConstraintName: "FK_invite_link_institution_slug",
  })
  institution?: User;

  /**
   * Group slug, such as "equipe-1", derived by the back from `groupName`.
   * Unique per institution. Named groupSlug because group is reserved in
   * Postgres.
   */
  @Column({ type: "varchar" })
  groupSlug!: string;

  /**
   * Name the institution typed, such as "Equipe de vendas". The back derives
   * `groupSlug` from it. Only the dashboard shows it.
   */
  @Column({ type: "varchar" })
  groupName!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
