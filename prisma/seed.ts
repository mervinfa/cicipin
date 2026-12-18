import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.rateLimitBucket.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.pushSubscription.deleteMany(),
    prisma.chatMessage.deleteMany(),
    prisma.favoriteVendor.deleteMany(),
    prisma.verifiedReview.deleteMany(),
    prisma.threadReply.deleteMany(),
    prisma.threadLike.deleteMany(),
    prisma.communityThread.deleteMany(),
    prisma.crowdsourcedPinVote.deleteMany(),
    prisma.crowdsourcedPin.deleteMany(),
    prisma.demandPin.deleteMany(),
    prisma.preOrderItem.deleteMany(),
    prisma.preOrder.deleteMany(),
    prisma.menuItem.deleteMany(),
    prisma.vendorSchedule.deleteMany(),
    prisma.vendor.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash("Cicipin1234!", 12);
  const now = new Date();
  const shareExpiresAt = new Date(now.getTime() + 4 * 60 * 60 * 1000);

  await prisma.user.create({
    data: {
      name: "Admin Cicipin",
      email: "admin@cicipin.com",
      passwordHash,
      role: "ADMIN",
    },
  });

  await prisma.user.create({
    data: {
      name: "Pembeli Cicipin",
      email: "pembeli@cicipin.com",
      passwordHash,
      role: "CUSTOMER",
    },
  });

  await prisma.user.create({
    data: {
      name: "Mbak Sari",
      email: "warung@cicipin.com",
      passwordHash,
      role: "VENDOR",
      vendor: {
        create: {
          businessName: "Warung Mbak Sari",
          category: "MAKANAN_BERAT",
          mobility: "STATIONARY",
          description: "Nasi ayam geprek dan es teh segar.",
          addressNote: "Depan Taman Indonesia Kaya, Semarang",
          baseLat: -6.9932,
          baseLng: 110.4203,
          isOpen: true,
          menuItems: {
            create: [
              {
                name: "Nasi Ayam Geprek",
                price: 15000,
                description: "Ayam geprek sambal bawang",
                tags: ["ayam", "geprek", "pedas"],
                stockStatus: "TERSEDIA",
              },
              {
                name: "Es Teh Manis",
                price: 4000,
                description: "Es teh melati dingin",
                tags: ["minuman", "teh"],
                stockStatus: "TERSEDIA",
              },
            ],
          },
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      name: "Mas Budi",
      email: "keliling@cicipin.com",
      passwordHash,
      role: "VENDOR",
      vendor: {
        create: {
          businessName: "Cilok Keliling Mas Budi",
          category: "JAJANAN_RINGAN",
          mobility: "MOBILE",
          description: "Cilok kuah dan bumbu kacang hangat.",
          addressNote: "Keliling area Simpang Lima",
          liveLat: -6.9905,
          liveLng: 110.4225,
          isOpen: true,
          shareExpiresAt,
          locationAt: now,
          menuItems: {
            create: [
              {
                name: "Cilok Bumbu Kacang",
                price: 5000,
                description: "Isi 10 butir hangat",
                tags: ["cilok", "jajanan"],
                stockStatus: "TERSEDIA",
              },
              {
                name: "Cilok Kuah Pedas",
                price: 8000,
                description: "Kuah kaldu pedas gurih",
                tags: ["cilok", "kuah", "pedas"],
                stockStatus: "TERSEDIA",
              },
            ],
          },
        },
      },
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
