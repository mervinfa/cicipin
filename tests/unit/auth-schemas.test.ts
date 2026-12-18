import { describe, expect, it } from "vitest";
import { registerSchema } from "@/features/auth/schemas";
import { startShareSchema } from "@/features/vendor-profile/schemas";

describe("auth & vendor schemas", () => {
  it("menolak field tak dikenal pada registerSchema (.strict())", () => {
    const res = registerSchema.safeParse({
      name: "Budi",
      email: "budi@mail.com",
      password: "password123",
      role: "CUSTOMER",
      extraField: "hack",
    });
    expect(res.success).toBe(false);
  });

  it("mewajibkan baseLocation untuk VENDOR STATIONARY", () => {
    const res = registerSchema.safeParse({
      name: "Sari",
      email: "sari@mail.com",
      password: "password123",
      role: "VENDOR",
      vendor: {
        businessName: "Cilok Bu Sari",
        category: "JAJANAN_RINGAN",
        mobility: "STATIONARY",
      },
    });
    expect(res.success).toBe(false);
  });

  it("menolak baseLocation untuk VENDOR MOBILE", () => {
    const res = registerSchema.safeParse({
      name: "Ujang",
      email: "ujang@mail.com",
      password: "password123",
      role: "VENDOR",
      vendor: {
        businessName: "Batagor Mang Ujang",
        category: "JAJANAN_RINGAN",
        mobility: "MOBILE",
        baseLocation: { lat: -6.99, lng: 110.42 },
      },
    });
    expect(res.success).toBe(false);
  });

  it("hanya menerima password ketat minimal 8 karakter dengan huruf, angka, dan simbol", () => {
    expect(
      registerSchema.safeParse({
        name: "Budi",
        email: "budi@cicipin.com",
        password: "password123",
        role: "CUSTOMER",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: "Budi",
        email: "budi@cicipin.com",
        password: "Cicipin1234!",
        role: "CUSTOMER",
      }).success,
    ).toBe(true);
  });

  it("hanya menerima durasi shareloc 1, 2, atau 4 jam", () => {
    expect(
      startShareSchema.safeParse({ lat: -6.99, lng: 110.42, durationHours: 2 }).success,
    ).toBe(true);
    expect(
      startShareSchema.safeParse({ lat: -6.99, lng: 110.42, durationHours: 3 }).success,
    ).toBe(false);
  });
});
