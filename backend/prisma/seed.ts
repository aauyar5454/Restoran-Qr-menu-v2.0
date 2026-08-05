import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const cities = [
  {
    name: "İstanbul",
    districts: [
      "Adalar", "Arnavutköy", "Ataşehir", "Avcılar", "Bağcılar", "Bahçelievler",
      "Bakırköy", "Başakşehir", "Bayrampaşa", "Beşiktaş", "Beykoz", "Beylikdüzü",
      "Beyoğlu", "Büyükçekmece", "Çatalca", "Çekmeköy", "Esenler", "Esenyurt",
      "Eyüpsultan", "Fatih", "Gaziosmanpaşa", "Güngören", "Kadıköy", "Kağıthane",
      "Kartal", "Küçükçekmece", "Maltepe", "Pendik", "Sancaktepe", "Sarıyer",
      "Şile", "Silivri", "Şişli", "Sultanbeyli", "Sultangazi", "Tuzla",
      "Ümraniye", "Üsküdar", "Zeytinburnu",
    ],
  },
  {
    name: "Ankara",
    districts: [
      "Akyurt", "Altındağ", "Ayaş", "Bala", "Beypazarı", "Çamlıdere",
      "Çankaya", "Çubuk", "Elmadağ", "Etimesgut", "Evren", "Gölbaşı",
      "Güdül", "Haymana", "Kahramankazan", "Kalecik", "Keçiören", "Kızılcahamam",
      "Mamak", "Nallıhan", "Polatlı", "Pursaklar", "Sincan", "Şereflikoçhisar",
      "Yenimahalle",
    ],
  },
  {
    name: "İzmir",
    districts: [
      "Aliağa", "Balçova", "Bayındır", "Bayraklı", "Bergama", "Beydağ",
      "Bornova", "Buca", "Çeşme", "Çiğli", "Dikili", "Foça",
      "Gaziemir", "Güzelbahçe", "Karabağlar", "Karaburun", "Karşıyaka", "Kemalpaşa",
      "Kınık", "Kiraz", "Konak", "Menderes", "Menemen", "Narlıdere",
      "Ödemiş", "Seferihisar", "Selçuk", "Tire", "Torbalı", "Urla",
    ],
  },
  {
    name: "Bursa",
    districts: [
      "Büyükorhan", "Gemlik", "Gürsu", "Harmancık", "İnegöl", "İznik",
      "Karacabey", "Keles", "Kestel", "Mudanya", "Mustafakemalpaşa", "Nilüfer",
      "Orhaneli", "Orhangazi", "Osmangazi", "Yenişehir", "Yıldırım",
    ],
  },
  {
    name: "Sakarya",
    districts: [
      "Adapazarı", "Akyazı", "Arifiye", "Erenler", "Ferizli", "Geyve",
      "Hendek", "Karapürçek", "Karasu", "Kaynarca", "Kocaali", "Pamukova",
      "Sapanca", "Serdivan", "Söğütlü", "Taraklı",
    ],
  },
  {
    name: "Kocaeli",
    districts: [
      "Başiskele", "Çayırova", "Darıca", "Derince", "Dilovası", "Gebze",
      "Gölcük", "İzmit", "Kandıra", "Karamürsel", "Kartepe", "Körfez",
    ],
  },
  {
    name: "Bilecik",
    districts: [
      "Merkez", "Bozüyük", "Gölpazarı", "İnhisar", "Osmaneli", "Pazaryeri",
      "Söğüt", "Yenipazar",
    ],
  },
  {
    name: "Konya",
    districts: [
      "Ahırlı", "Akören", "Akşehir", "Altınekin", "Beyşehir", "Bozkır",
      "Cihanbeyli", "Çeltik", "Çumra", "Derbent", "Derebucak", "Doğanhisar",
      "Emirgazi", "Ereğli", "Güneysınır", "Hadim", "Halkapınar", "Hüyük",
      "Ilgın", "Kadınhanı", "Karapınar", "Karatay", "Kulu", "Meram",
      "Sarayönü", "Selçuklu", "Seydişehir", "Taşkent", "Tuzlukçu", "Yalıhüyük",
      "Yunak",
    ],
  },
  {
    name: "Düzce",
    districts: [
      "Akçakoca", "Cumayeri", "Çilimli", "Gölyaka", "Gümüşova",
      "Kaynaşlı", "Merkez", "Yığılca",
    ],
  },
  {
    name: "Bolu",
    districts: [
      "Dörtdivan", "Gerede", "Göynük", "Kıbrıscık", "Mengen",
      "Merkez", "Mudurnu", "Seben", "Yeniçağa",
    ],
  },
];

async function main() {
  console.log("Seed başlıyor...");

  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.admin.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: adminHash,
      supportPhone: "0850 123 4567",
    },
  });
  console.log("✓ Admin: admin / admin123");

  for (const cityData of cities) {
    const city = await prisma.city.upsert({
      where: { name: cityData.name },
      update: {},
      create: { name: cityData.name },
    });

    for (const districtName of cityData.districts) {
      await prisma.district.upsert({
        where: { name_cityId: { name: districtName, cityId: city.id } },
        update: {},
        create: { name: districtName, cityId: city.id },
      });
    }

    console.log(`  ✓ ${cityData.name} (${cityData.districts.length} ilçe)`);
  }

  console.log("✓ İl/İlçe verileri eklendi");
  console.log("Seed tamamlandı!");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
