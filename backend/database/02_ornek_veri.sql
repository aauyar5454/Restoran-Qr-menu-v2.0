-- BSM211 - QR Menu Yonetim Sistemi
-- Ornek veriler

INSERT INTO sehirler (ad) VALUES
    ('İstanbul'), ('Ankara'), ('İzmir'), ('Bursa'), ('Sakarya'), ('Kocaeli'), ('Bilecik'), ('Konya'), ('Düzce'), ('Bolu');

INSERT INTO ilceler (ad, sehir_id) VALUES
    -- İstanbul (1)
    ('Adalar',1),('Arnavutköy',1),('Ataşehir',1),('Avcılar',1),('Bağcılar',1),('Bahçelievler',1),
    ('Bakırköy',1),('Başakşehir',1),('Bayrampaşa',1),('Beşiktaş',1),('Beykoz',1),('Beylikdüzü',1),
    ('Beyoğlu',1),('Büyükçekmece',1),('Çatalca',1),('Çekmeköy',1),('Esenler',1),('Esenyurt',1),
    ('Eyüpsultan',1),('Fatih',1),('Gaziosmanpaşa',1),('Güngören',1),('Kadıköy',1),('Kağıthane',1),
    ('Kartal',1),('Küçükçekmece',1),('Maltepe',1),('Pendik',1),('Sancaktepe',1),('Sarıyer',1),
    ('Şile',1),('Silivri',1),('Şişli',1),('Sultanbeyli',1),('Sultangazi',1),('Tuzla',1),
    ('Ümraniye',1),('Üsküdar',1),('Zeytinburnu',1),
    -- Ankara (2)
    ('Akyurt',2),('Altındağ',2),('Ayaş',2),('Bala',2),('Beypazarı',2),('Çamlıdere',2),
    ('Çankaya',2),('Çubuk',2),('Elmadağ',2),('Etimesgut',2),('Evren',2),('Gölbaşı',2),
    ('Güdül',2),('Haymana',2),('Kahramankazan',2),('Kalecik',2),('Keçiören',2),('Kızılcahamam',2),
    ('Mamak',2),('Nallıhan',2),('Polatlı',2),('Pursaklar',2),('Sincan',2),('Şereflikoçhisar',2),('Yenimahalle',2),
    -- İzmir (3)
    ('Aliağa',3),('Balçova',3),('Bayındır',3),('Bayraklı',3),('Bergama',3),('Beydağ',3),
    ('Bornova',3),('Buca',3),('Çeşme',3),('Çiğli',3),('Dikili',3),('Foça',3),
    ('Gaziemir',3),('Güzelbahçe',3),('Karabağlar',3),('Karaburun',3),('Karşıyaka',3),('Kemalpaşa',3),
    ('Kınık',3),('Kiraz',3),('Konak',3),('Menderes',3),('Menemen',3),('Narlıdere',3),
    ('Ödemiş',3),('Seferihisar',3),('Selçuk',3),('Tire',3),('Torbalı',3),('Urla',3),
    -- Bursa (4)
    ('Büyükorhan',4),('Gemlik',4),('Gürsu',4),('Harmancık',4),('İnegöl',4),('İznik',4),
    ('Karacabey',4),('Keles',4),('Kestel',4),('Mudanya',4),('Mustafakemalpaşa',4),('Nilüfer',4),
    ('Orhaneli',4),('Orhangazi',4),('Osmangazi',4),('Yenişehir',4),('Yıldırım',4),
    -- Sakarya (5)
    ('Adapazarı',5),('Akyazı',5),('Arifiye',5),('Erenler',5),('Ferizli',5),('Geyve',5),
    ('Hendek',5),('Karapürçek',5),('Karasu',5),('Kaynarca',5),('Kocaali',5),('Pamukova',5),
    ('Sapanca',5),('Serdivan',5),('Söğütlü',5),('Taraklı',5),
    -- Kocaeli (6)
    ('Başiskele',6),('Çayırova',6),('Darıca',6),('Derince',6),('Dilovası',6),('Gebze',6),
    ('Gölcük',6),('İzmit',6),('Kandıra',6),('Karamürsel',6),('Kartepe',6),('Körfez',6),
    -- Bilecik (7)
    ('Merkez',7),('Bozüyük',7),('Gölpazarı',7),('İnhisar',7),('Osmaneli',7),('Pazaryeri',7),('Söğüt',7),('Yenipazar',7),
    -- Konya (8)
    ('Ahırlı',8),('Akören',8),('Akşehir',8),('Altınekin',8),('Beyşehir',8),('Bozkır',8),
    ('Cihanbeyli',8),('Çeltik',8),('Çumra',8),('Derbent',8),('Derebucak',8),('Doğanhisar',8),
    ('Emirgazi',8),('Ereğli',8),('Güneysınır',8),('Hadim',8),('Halkapınar',8),('Hüyük',8),
    ('Ilgın',8),('Kadınhanı',8),('Karapınar',8),('Karatay',8),('Kulu',8),('Meram',8),
    ('Sarayönü',8),('Selçuklu',8),('Seydişehir',8),('Taşkent',8),('Tuzlukçu',8),('Yalıhüyük',8),('Yunak',8),
    -- Düzce (9)
    ('Akçakoca',9),('Cumayeri',9),('Çilimli',9),('Gölyaka',9),('Gümüşova',9),('Kaynaşlı',9),('Merkez',9),('Yığılca',9),
    -- Bolu (10)
    ('Dörtdivan',10),('Gerede',10),('Göynük',10),('Kıbrıscık',10),('Mengen',10),('Merkez',10),('Mudurnu',10),('Seben',10),('Yeniçağa',10);

INSERT INTO mahalleler (ad, ilce_id) VALUES
    ('Caferağa', (SELECT id FROM ilceler WHERE ad='Kadıköy' AND sehir_id=1)),
    ('Levent', (SELECT id FROM ilceler WHERE ad='Beşiktaş' AND sehir_id=1)),
    ('Arabacıalanı', (SELECT id FROM ilceler WHERE ad='Serdivan' AND sehir_id=5));

-- admin / admin123
INSERT INTO hesaplar (kullanici_adi, parola_hash, hesap_tipi)
VALUES ('admin', '$2b$10$eFGO1ZQ1Jb4hNRMlFg5ozukI3LqXDPY3jwXMq9Wl1HZDm6NWMLr9i', 'ADMIN');
INSERT INTO admin_hesaplari (hesap_id, destek_telefonu)
VALUES (1, '0850 123 4567');

INSERT INTO qr_kodlari (kisa_kod, durum) VALUES
    ('QR-A1B2', 'AVAILABLE'), ('QR-C3D4', 'AVAILABLE'),
    ('QR-E5F6', 'AVAILABLE'), ('QR-G7H8', 'AVAILABLE');

-- sifreler: sifre123
INSERT INTO hesaplar (kullanici_adi, parola_hash, hesap_tipi) VALUES
    ('lezzet_duragi', '$2b$10$0qKMBVshUsEhRKc4lcZtuuMvbuwNAXcrAR6hfCOdy6rG1dfBaohyq', 'RESTORAN'),
    ('sahil_cafe',    '$2b$10$0qKMBVshUsEhRKc4lcZtuuMvbuwNAXcrAR6hfCOdy6rG1dfBaohyq', 'RESTORAN');

INSERT INTO restoranlar (id, ad, slug, sahip_adi, telefon, eposta, sehir_id, ilce_id, mahalle_id, tam_adres, abonelik_bitis)
SELECT h.id, v.ad, v.slug, v.sahip_adi, v.telefon, v.eposta, v.sehir_id, i.id, m.id, v.tam_adres, v.abonelik_bitis
FROM (VALUES
    ('lezzet_duragi', 'Lezzet Durağı', 'lezzet-duragi', 'Ahmet Yılmaz', '+90 532 111 22 33', 'lezzet@example.com', 1, 'Kadıköy', 'Caferağa', 'Caferağa Mah. Moda Cad. No:12', (CURRENT_DATE + INTERVAL '1 year')::date),
    ('sahil_cafe',    'Sahil Cafe',    'sahil-cafe',    'Elif Demir',   '+90 532 444 55 66', 'sahil@example.com', 5, 'Serdivan', 'Arabacıalanı', 'Arabacıalanı Mah. Sahil Yolu No:4', (CURRENT_DATE + INTERVAL '6 months')::date)
) AS v(kullanici_adi, ad, slug, sahip_adi, telefon, eposta, sehir_id, ilce_ad, mahalle_ad, tam_adres, abonelik_bitis)
JOIN hesaplar h ON h.kullanici_adi = v.kullanici_adi
JOIN ilceler i ON i.ad = v.ilce_ad AND i.sehir_id = v.sehir_id
JOIN mahalleler m ON m.ad = v.mahalle_ad AND m.ilce_id = i.id;

UPDATE qr_kodlari SET durum = 'ASSIGNED', restoran_id = 2 WHERE kisa_kod = 'QR-A1B2';
UPDATE qr_kodlari SET durum = 'ASSIGNED', restoran_id = 3 WHERE kisa_kod = 'QR-C3D4';

INSERT INTO tema_ayarlari (restoran_id) VALUES (2), (3);

INSERT INTO kategoriler (restoran_id, ad, sira) VALUES
    (2, 'Başlangıçlar', 0), (2, 'Ana Yemekler', 1), (3, 'Sıcak İçecekler', 0);

INSERT INTO urunler (kategori_id, restoran_id, ad, aciklama, fiyat) VALUES
    (1, 2, 'Mercimek Çorbası', 'Ev yapımı, taze', 120.00),
    (2, 2, 'Izgara Tavuk', 'Pilav ve salata ile', 250.00),
    (3, 3, 'Türk Kahvesi', 'Lokumlu servis', 90.00);

INSERT INTO kampanya_menuleri (restoran_id, ad, kampanya_fiyati, aktif_mi) VALUES
    (2, 'Çorba + Ana Yemek Menüsü', 320.00, FALSE);

INSERT INTO kampanya_menu_urunleri (kampanya_id, urun_id, adet) VALUES
    (1, 1, 1), (1, 2, 1);

-- fiyat kontrolu trg_kampanya_indirim_dogrula tetikleyicisinde yapilir
UPDATE kampanya_menuleri SET aktif_mi = TRUE WHERE id = 1;

INSERT INTO talepler (restoran_id, konu, aciklama, durum, yanit) VALUES
    (2, 'Logo güncellenmiyor', 'Panelden logo yüklüyorum ama menüde eski logo görünüyor.', 'BEKLEMEDE', NULL),
    (3, 'QR kod yeniden basım talebi', 'Masadaki QR kodumuz yıprandı, yeni bir tane rica ediyoruz.', 'COZULDU', 'Yeni QR kodunuz kargoya verildi.');
