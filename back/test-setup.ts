import "reflect-metadata";

process.env.LOG_LEVEL = process.env.LOG_LEVEL || "fatal";

process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/test";
