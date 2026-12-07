import "reflect-metadata";

process.env.LOG_LEVEL = process.env.LOG_LEVEL || "fatal";

process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/test";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
process.env.JWT_EXPIRATION = process.env.JWT_EXPIRATION || "15m";
process.env.JWT_ISSUER = process.env.JWT_ISSUER || "desconfia";
process.env.INVITE_COOKIE_SECRET =
  process.env.INVITE_COOKIE_SECRET || "test-invite-cookie-secret-32-chars-min";
