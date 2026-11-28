import { describe, expect, it } from "vitest";
import { CHAVES_BACKUP } from "@/lib/dados";
import { CHAVES_STORAGE_PPL_V4 } from "./pplV4";

describe("chaves do PPL v4", () => {
  it("nunca entram no backup (saem do ar na migração)", () => {
    expect(CHAVES_STORAGE_PPL_V4.filter((k) => CHAVES_BACKUP.includes(k))).toEqual([]);
  });
});
