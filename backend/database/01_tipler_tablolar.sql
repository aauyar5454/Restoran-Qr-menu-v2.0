-- BSM211 - QR Menu Yonetim Sistemi
-- Enum tipleri ve tablolar

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

CREATE TYPE hesap_tipi_enum AS ENUM ('ADMIN', 'RESTORAN');
CREATE TYPE qr_durum_enum AS ENUM ('AVAILABLE', 'ASSIGNED', 'CANCELLED');
CREATE TYPE talep_durum_enum AS ENUM ('BEKLEMEDE', 'INCELENIYOR', 'COZULDU', 'REDDEDILDI');

-- hesaplar: ust tablo (kalitim), admin_hesaplari ve restoranlar bunu referans alir
CREATE TABLE hesaplar (
    id               BIGSERIAL PRIMARY KEY,
    kullanici_adi    VARCHAR(50)  NOT NULL UNIQUE,
    parola_hash      VARCHAR(255) NOT NULL,
    hesap_tipi       hesap_tipi_enum NOT NULL,
    olusturma_tarihi TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE admin_hesaplari (
    hesap_id         BIGINT PRIMARY KEY REFERENCES hesaplar(id) ON DELETE CASCADE,
    destek_telefonu  VARCHAR(20)
);

CREATE TABLE sehirler (
    id   SERIAL PRIMARY KEY,
    ad   VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE ilceler (
    id        SERIAL PRIMARY KEY,
    ad        VARCHAR(80) NOT NULL,
    sehir_id  INT NOT NULL REFERENCES sehirler(id),
    UNIQUE (ad, sehir_id)
);

CREATE TABLE mahalleler (
    id       SERIAL PRIMARY KEY,
    ad       VARCHAR(80) NOT NULL,
    ilce_id  INT NOT NULL REFERENCES ilceler(id),
    UNIQUE (ad, ilce_id)
);

CREATE TABLE restoranlar (
    id                  BIGINT PRIMARY KEY REFERENCES hesaplar(id) ON DELETE CASCADE,
    ad                  VARCHAR(150) NOT NULL,
    slug                VARCHAR(160) NOT NULL UNIQUE,
    sahip_adi           VARCHAR(100) NOT NULL,
    telefon             VARCHAR(20)  NOT NULL,
    eposta              VARCHAR(150) NOT NULL UNIQUE,
    sehir_id            INT REFERENCES sehirler(id),
    ilce_id             INT REFERENCES ilceler(id),
    mahalle_id          INT REFERENCES mahalleler(id),
    sokak_adresi        TEXT,
    enlem               DOUBLE PRECISION,
    boylam              DOUBLE PRECISION,
    tam_adres           TEXT,
    logo_url            TEXT,
    abonelik_baslangic  DATE NOT NULL DEFAULT CURRENT_DATE,
    abonelik_bitis      DATE NOT NULL,
    aktif_mi            BOOLEAN NOT NULL DEFAULT TRUE,
    olusturma_tarihi    TIMESTAMP NOT NULL DEFAULT now(),
    guncelleme_tarihi   TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_restoranlar_aktif ON restoranlar (aktif_mi);
CREATE INDEX idx_restoranlar_abonelik_bitis ON restoranlar (abonelik_bitis);
CREATE INDEX idx_restoranlar_ad ON restoranlar (ad);

CREATE TABLE qr_kodlari (
    id                BIGSERIAL PRIMARY KEY,
    kisa_kod          VARCHAR(20) NOT NULL UNIQUE,
    durum             qr_durum_enum NOT NULL DEFAULT 'AVAILABLE',
    restoran_id       BIGINT UNIQUE REFERENCES restoranlar(id),
    olusturma_tarihi  TIMESTAMP NOT NULL DEFAULT now(),
    guncelleme_tarihi TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_qr_kodlari_durum ON qr_kodlari (durum);

CREATE TABLE kategoriler (
    id                BIGSERIAL PRIMARY KEY,
    restoran_id       BIGINT NOT NULL REFERENCES restoranlar(id) ON DELETE CASCADE,
    ad                VARCHAR(100) NOT NULL,
    sira              INT NOT NULL DEFAULT 0,
    aktif_mi          BOOLEAN NOT NULL DEFAULT TRUE,
    olusturma_tarihi  TIMESTAMP NOT NULL DEFAULT now(),
    guncelleme_tarihi TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_kategoriler_restoran ON kategoriler (restoran_id, aktif_mi, sira);

CREATE TABLE urunler (
    id                BIGSERIAL PRIMARY KEY,
    kategori_id       BIGINT NOT NULL REFERENCES kategoriler(id) ON DELETE CASCADE,
    restoran_id       BIGINT NOT NULL REFERENCES restoranlar(id) ON DELETE CASCADE,
    ad                VARCHAR(150) NOT NULL,
    aciklama          TEXT,
    fiyat             NUMERIC(10,2) NOT NULL,
    gorsel_url        TEXT,
    kalori            INT,
    hazirlanma_suresi INT,
    stokta_mi         BOOLEAN NOT NULL DEFAULT TRUE,
    sira              INT NOT NULL DEFAULT 0,
    olusturma_tarihi  TIMESTAMP NOT NULL DEFAULT now(),
    guncelleme_tarihi TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_urunler_kategori ON urunler (kategori_id, stokta_mi, sira);
CREATE INDEX idx_urunler_restoran ON urunler (restoran_id);

CREATE TABLE kampanya_menuleri (
    id                BIGSERIAL PRIMARY KEY,
    restoran_id       BIGINT NOT NULL REFERENCES restoranlar(id) ON DELETE CASCADE,
    ad                VARCHAR(150) NOT NULL,
    kampanya_fiyati   NUMERIC(10,2) NOT NULL,
    aktif_mi          BOOLEAN NOT NULL DEFAULT TRUE,
    olusturma_tarihi  TIMESTAMP NOT NULL DEFAULT now(),
    guncelleme_tarihi TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE kampanya_menu_urunleri (
    id           BIGSERIAL PRIMARY KEY,
    kampanya_id  BIGINT NOT NULL REFERENCES kampanya_menuleri(id) ON DELETE CASCADE,
    urun_id      BIGINT NOT NULL REFERENCES urunler(id),
    adet         INT NOT NULL DEFAULT 1
);

CREATE TABLE tema_ayarlari (
    id                       BIGSERIAL PRIMARY KEY,
    restoran_id              BIGINT NOT NULL UNIQUE REFERENCES restoranlar(id) ON DELETE CASCADE,
    arkaplan_rengi           VARCHAR(10) NOT NULL DEFAULT '#ffffff',
    yazi_tipi                VARCHAR(40) NOT NULL DEFAULT 'inter',
    kategori_arkaplan_rengi  VARCHAR(10) NOT NULL DEFAULT '#f3f4f6',
    kategori_yazi_rengi      VARCHAR(10) NOT NULL DEFAULT '#111827',
    aktif_kategori_rengi     VARCHAR(10) NOT NULL DEFAULT '#3b82f6',
    kart_arkaplan_rengi      VARCHAR(10) NOT NULL DEFAULT '#ffffff',
    kart_kenarlik_rengi      VARCHAR(10) NOT NULL DEFAULT '#e5e7eb',
    kart_kenarlik_radius     INT NOT NULL DEFAULT 8,
    urun_adi_rengi           VARCHAR(10) NOT NULL DEFAULT '#111827',
    aciklama_rengi           VARCHAR(10) NOT NULL DEFAULT '#6b7280',
    fiyat_rengi              VARCHAR(10) NOT NULL DEFAULT '#ef4444',
    kampanya_arkaplan_rengi  VARCHAR(10) NOT NULL DEFAULT '#fef3c7',
    kampanya_kenarlik_rengi  VARCHAR(10) NOT NULL DEFAULT '#f59e0b',
    hazir_tema               VARCHAR(40),
    guncelleme_tarihi        TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE oturumlar (
    id                   BIGSERIAL PRIMARY KEY,
    hesap_id             BIGINT NOT NULL REFERENCES hesaplar(id) ON DELETE CASCADE,
    token_hash           VARCHAR(255) NOT NULL,
    olusturma_tarihi     TIMESTAMP NOT NULL DEFAULT now(),
    son_kullanma_tarihi  TIMESTAMP NOT NULL,
    iptal_edildi_mi      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_oturumlar_hesap ON oturumlar (hesap_id);

CREATE TABLE odemeler (
    id                BIGSERIAL PRIMARY KEY,
    restoran_id       BIGINT NOT NULL REFERENCES restoranlar(id) ON DELETE CASCADE,
    tutar             NUMERIC(10,2) NOT NULL DEFAULT 0,
    odeme_tarihi      TIMESTAMP NOT NULL DEFAULT now(),
    donem_baslangic   DATE NOT NULL,
    donem_bitis       DATE NOT NULL,
    odeme_yontemi     VARCHAR(30)
);

-- restoran sahibinin yonetim panelinden admine acabilecegi destek talebi
CREATE TABLE talepler (
    id                BIGSERIAL PRIMARY KEY,
    restoran_id       BIGINT NOT NULL REFERENCES restoranlar(id) ON DELETE CASCADE,
    konu              VARCHAR(150) NOT NULL,
    aciklama          TEXT NOT NULL,
    durum             talep_durum_enum NOT NULL DEFAULT 'BEKLEMEDE',
    yanit             TEXT,
    olusturma_tarihi  TIMESTAMP NOT NULL DEFAULT now(),
    guncelleme_tarihi TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_talepler_restoran ON talepler (restoran_id);
CREATE INDEX idx_talepler_durum ON talepler (durum);
