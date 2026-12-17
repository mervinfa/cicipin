import { describe, expect, it } from "vitest";
import { createCrowdPinSchema, voteCrowdPinSchema } from "@/features/crowd-pins/schemas";
import { createDemandPinSchema } from "@/features/demand/schemas";
import { createReviewSchema } from "@/features/reviews/schemas";
import { createReplySchema, createThreadSchema } from "@/features/threads/schemas";

describe("Adi feature Zod schemas", () => {
  it("menolak field tak dikenal (.strict()) pada semua skema mutasi", () => {
    expect(
      createDemandPinSchema.safeParse({
        foodQuery: "batagor",
        lat: -6.99,
        lng: 110.42,
        userId: "evil",
      }).success,
    ).toBe(false);

    expect(
      createCrowdPinSchema.safeParse({
        label: "Siomay",
        lat: -6.99,
        lng: 110.42,
        reporterId: "evil",
      }).success,
    ).toBe(false);

    expect(
      voteCrowdPinSchema.safeParse({
        isPresent: true,
        userId: "evil",
      }).success,
    ).toBe(false);

    expect(
      createThreadSchema.safeParse({
        content: "Cilok buka di depan kampus",
        lat: -6.99,
        lng: 110.42,
        authorId: "evil",
      }).success,
    ).toBe(false);

    expect(
      createReplySchema.safeParse({
        content: "Mantap",
        extra: 1,
      }).success,
    ).toBe(false);

    expect(
      createReviewSchema.safeParse({
        preOrderId: "po-1",
        rating: 5,
        content: "Enak sekali",
        vendorId: "evil",
      }).success,
    ).toBe(false);
  });

  it("mewajibkan salah satu vendorId atau label pada crowdsourced pin", () => {
    expect(
      createCrowdPinSchema.safeParse({
        lat: -6.99,
        lng: 110.42,
      }).success,
    ).toBe(false);

    expect(
      createCrowdPinSchema.safeParse({
        label: "Cilok Gerobak Merah",
        lat: -6.99,
        lng: 110.42,
      }).success,
    ).toBe(true);
  });
});
