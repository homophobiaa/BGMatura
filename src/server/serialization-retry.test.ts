import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { isSerializationFailure } from "./serialization-retry";

describe("isSerializationFailure", () => {
  it("recognizes Prisma's P2034 write-conflict error", () => {
    const error = new Prisma.PrismaClientKnownRequestError("Transaction failed due to a write conflict", { code: "P2034", clientVersion: "test" });
    expect(isSerializationFailure(error)).toBe(true);
  });

  it("recognizes a driver adapter error carrying PostgreSQL's 40001 code", () => {
    const error = new Error("could not serialize access", { cause: { kind: "postgres", originalCode: "40001" } });
    error.name = "DriverAdapterError";
    expect(isSerializationFailure(error)).toBe(true);
  });

  it("does not retry other failures", () => {
    expect(isSerializationFailure(new Prisma.PrismaClientKnownRequestError("Unique constraint", { code: "P2002", clientVersion: "test" }))).toBe(false);
    expect(isSerializationFailure(new Error("deadlock", { cause: { originalCode: "40P01" } }))).toBe(false);
    expect(isSerializationFailure(new Error("plain"))).toBe(false);
    expect(isSerializationFailure("not an error")).toBe(false);
  });
});
