import { ConflictException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PinoLogger } from "nestjs-pino";
import { LessThan, QueryFailedError, type Repository } from "typeorm";
import { Role } from "./enums/role.enum";
import { User } from "./user.entity";

/** Unique constraint on `user.institutionSlug`, named in the migration. */
const INSTITUTION_SLUG_CONSTRAINT = "UQ_user_institution_slug";
const UNIQUE_VIOLATION = "23505";

/**
 * The slug service checks that a slug is free before using it, but two
 * requests can still pick the same slug at the same time. The unique
 * constraint catches that, and this turns it into a 409 instead of a 500.
 */
function rethrowSlugConflict(error: unknown): never {
  const driverError =
    error instanceof QueryFailedError
      ? (error.driverError as { code?: string; constraint?: string })
      : undefined;
  if (
    driverError?.code === UNIQUE_VIOLATION &&
    driverError.constraint === INSTITUTION_SLUG_CONSTRAINT
  ) {
    throw new ConflictException("Institution slug already taken");
  }
  throw error;
}

@Injectable()
export class UserService {
  constructor(
    private readonly logger: PinoLogger,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  /**
   * `passwordHash` is `select: false` on the entity, so `findByEmail` above
   * leaves it out by design. This explicit `addSelect` is the only path that
   * should ever pull it into memory, for the password login.
   */
  async findByEmailWithPasswordHash(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder("user")
      .addSelect("user.passwordHash")
      .where("user.email = :email", { email })
      .getOne();
  }

  async setPasswordHash(userId: string, passwordHash: string): Promise<void> {
    await this.userRepository.update({ id: userId }, { passwordHash });
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.userRepository.update({ id: userId }, { isEmailVerified: true });
  }

  async markApproved(userId: string): Promise<void> {
    await this.userRepository.update({ id: userId }, { isApproved: true });
  }

  /** Institution accounts waiting for the Bolder's release, oldest first. */
  async findPendingApproval(): Promise<User[]> {
    return this.userRepository.find({
      where: { role: Role.Institution, isApproved: false },
      order: { createdAt: "ASC" },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async findByInstitutionSlug(institutionSlug: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { institutionSlug } });
  }

  async setInstitutionOnboarding(
    userId: string,
    institutionName: string,
    institutionSlug: string,
  ): Promise<void> {
    await this.userRepository
      .update({ id: userId }, { institutionName, institutionSlug })
      .catch(rethrowSlugConflict);
  }

  async create(data: Partial<User>): Promise<User> {
    const user = this.userRepository.create(data);
    const saved = await this.userRepository
      .save(user)
      .catch(rethrowSlugConflict);
    this.logger.info({ userId: saved.id }, "User created");
    return saved;
  }

  async save(user: User): Promise<User> {
    const saved = await this.userRepository.save(user);
    this.logger.info({ userId: saved.id }, "User updated");
    return saved;
  }

  /**
   * Deletes the account and, in the same transaction, the game events of its
   * institution. The foreign keys cascade to its consent records, refresh
   * tokens, magic link tokens and invite links. `game_event` keeps only a
   * copy of the slug, with no foreign key, so the database alone would keep
   * the events, and a later account that got the freed slug would see them.
   */
  async delete(userId: string): Promise<void> {
    const deletedEvents = await this.userRepository.manager.transaction(
      async (manager) => {
        const user = await manager.findOne(User, {
          where: { id: userId },
          select: { id: true, institutionSlug: true },
        });
        if (!user) return 0;
        let events = 0;
        if (user.institutionSlug) {
          const result: [unknown[], number] = await manager.query(
            `DELETE FROM "game_event" WHERE "institutionSlug" = $1`,
            [user.institutionSlug],
          );
          events = result[1] ?? 0;
        }
        await manager.delete(User, { id: userId });
        return events;
      },
    );
    this.logger.info({ userId, deletedEvents }, "User deleted");
  }

  /**
   * Institution accounts that never confirmed the e-mail and were created
   * before `createdBefore`. Such an account cannot log in, so it has no links
   * and no events.
   */
  async findUnverifiedCreatedBefore(createdBefore: Date): Promise<User[]> {
    return this.userRepository.find({
      where: {
        role: Role.Institution,
        isEmailVerified: false,
        createdAt: LessThan(createdBefore),
      },
      select: { id: true },
    });
  }

  async updateLastLoginAt(
    userId: string,
    lastLoginAt = new Date(),
  ): Promise<void> {
    await this.userRepository.update({ id: userId }, { lastLoginAt });
  }
}
