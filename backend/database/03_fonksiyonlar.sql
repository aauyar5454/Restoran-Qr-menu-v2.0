-- BSM211 - QR Menu Yonetim Sistemi
-- Islevler / saklı yordamlar

-- yeni restoran hesabi acar, slug cakismasini cozer, verilmisse qr atar
CREATE OR REPLACE PROCEDURE sp_restoran_olustur(
    p_kullanici_adi     VARCHAR,
    p_parola_hash       VARCHAR,
    p_base_slug         VARCHAR,
    p_ad                VARCHAR,
    p_sahip_adi         VARCHAR,
    p_telefon           VARCHAR,
    p_eposta            VARCHAR,
    p_sehir_id          INT,
    p_ilce_id           INT,
    p_mahalle_id        INT,
    p_sokak_adresi      TEXT,
    p_enlem             DOUBLE PRECISION,
    p_boylam            DOUBLE PRECISION,
    p_tam_adres         TEXT,
    p_abonelik_baslangic DATE,
    p_abonelik_bitis    DATE,
    p_qr_kisa_kod       VARCHAR,
    INOUT p_restoran_id BIGINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_hesap_id BIGINT;
    v_slug     VARCHAR := p_base_slug;
    v_counter  INT := 2;
BEGIN
    WHILE EXISTS (SELECT 1 FROM restoranlar WHERE slug = v_slug) LOOP
        v_slug := p_base_slug || '-' || v_counter;
        v_counter := v_counter + 1;
    END LOOP;

    IF p_qr_kisa_kod IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM qr_kodlari WHERE kisa_kod = p_qr_kisa_kod) THEN
            RAISE EXCEPTION 'Bu QR kod bulunamadı';
        END IF;
        IF (SELECT durum FROM qr_kodlari WHERE kisa_kod = p_qr_kisa_kod) <> 'AVAILABLE' THEN
            RAISE EXCEPTION 'Bu QR kod zaten kullanımda';
        END IF;
    END IF;

    INSERT INTO hesaplar (kullanici_adi, parola_hash, hesap_tipi)
    VALUES (p_kullanici_adi, p_parola_hash, 'RESTORAN')
    RETURNING id INTO v_hesap_id;

    INSERT INTO restoranlar (
        id, ad, slug, sahip_adi, telefon, eposta, sehir_id, ilce_id, mahalle_id,
        sokak_adresi, enlem, boylam, tam_adres, abonelik_baslangic, abonelik_bitis
    )
    VALUES (
        v_hesap_id, p_ad, v_slug, p_sahip_adi, p_telefon, p_eposta, p_sehir_id, p_ilce_id, p_mahalle_id,
        p_sokak_adresi, p_enlem, p_boylam, p_tam_adres,
        COALESCE(p_abonelik_baslangic, CURRENT_DATE), p_abonelik_bitis
    )
    RETURNING id INTO p_restoran_id;

    INSERT INTO tema_ayarlari (restoran_id) VALUES (p_restoran_id);

    IF p_qr_kisa_kod IS NOT NULL THEN
        UPDATE qr_kodlari SET durum = 'ASSIGNED', restoran_id = p_restoran_id
        WHERE kisa_kod = p_qr_kisa_kod;
    END IF;
END;
$$;

-- isim, il, ilce, durum filtreleriyle restoran arama; toplam sayiyi da dondurur
CREATE OR REPLACE FUNCTION fn_restoran_ara(
    p_arama    VARCHAR DEFAULT NULL,
    p_sehir_id INT DEFAULT NULL,
    p_ilce_id  INT DEFAULT NULL,
    p_durum    VARCHAR DEFAULT NULL,
    p_limit    INT DEFAULT 20,
    p_offset   INT DEFAULT 0
)
RETURNS TABLE (
    id                 BIGINT,
    ad                 VARCHAR,
    sahip_adi          VARCHAR,
    telefon            VARCHAR,
    eposta             VARCHAR,
    slug               VARCHAR,
    aktif_mi           BOOLEAN,
    abonelik_baslangic DATE,
    abonelik_bitis     DATE,
    sehir_adi          VARCHAR,
    ilce_adi           VARCHAR,
    qr_kisa_kod        VARCHAR,
    qr_durum           qr_durum_enum,
    olusturma_tarihi   TIMESTAMP,
    toplam_sayi        BIGINT
)
LANGUAGE sql
AS $$
    SELECT r.id, r.ad, r.sahip_adi, r.telefon, r.eposta, r.slug, r.aktif_mi,
           r.abonelik_baslangic, r.abonelik_bitis, s.ad, i.ad, q.kisa_kod, q.durum,
           r.olusturma_tarihi,
           COUNT(*) OVER() AS toplam_sayi
    FROM restoranlar r
    LEFT JOIN sehirler s ON s.id = r.sehir_id
    LEFT JOIN ilceler i ON i.id = r.ilce_id
    LEFT JOIN qr_kodlari q ON q.restoran_id = r.id
    WHERE (p_arama IS NULL OR r.ad ILIKE '%' || p_arama || '%')
      AND (p_sehir_id IS NULL OR r.sehir_id = p_sehir_id)
      AND (p_ilce_id IS NULL OR r.ilce_id = p_ilce_id)
      AND (p_durum IS NULL
           OR (p_durum = 'active' AND r.aktif_mi = TRUE)
           OR (p_durum = 'inactive' AND r.aktif_mi = FALSE))
    ORDER BY r.olusturma_tarihi DESC
    LIMIT p_limit OFFSET p_offset;
$$;

-- qr kodunu iptal eder, hesabi ve bagli tum verileri siler
CREATE OR REPLACE PROCEDURE sp_restoran_sil(p_restoran_id BIGINT)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE qr_kodlari SET durum = 'CANCELLED', restoran_id = NULL
    WHERE restoran_id = p_restoran_id;

    DELETE FROM hesaplar WHERE id = p_restoran_id;
END;
$$;

-- admin bir destek talebine durum/yanit atar (COZULDU/REDDEDILDI icin yanit sarti tetikleyicide kontrol edilir)
CREATE OR REPLACE PROCEDURE sp_talep_yanitla(
    p_talep_id BIGINT,
    p_durum    VARCHAR,
    p_yanit    TEXT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE talepler
    SET durum = p_durum::talep_durum_enum,
        yanit = COALESCE(p_yanit, yanit)
    WHERE id = p_talep_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Talep bulunamadı: %', p_talep_id;
    END IF;
END;
$$;

-- abonelik bitis tarihini gunceller, hesabi aktiflestirir, odeme kaydi olusturur
CREATE OR REPLACE FUNCTION fn_abonelik_yenile(
    p_restoran_id   BIGINT,
    p_yeni_bitis    DATE,
    p_tutar         NUMERIC DEFAULT 0,
    p_odeme_yontemi VARCHAR DEFAULT NULL
)
RETURNS DATE
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE restoranlar
    SET abonelik_bitis = p_yeni_bitis, aktif_mi = TRUE
    WHERE id = p_restoran_id;

    INSERT INTO odemeler (restoran_id, tutar, donem_baslangic, donem_bitis, odeme_yontemi)
    VALUES (p_restoran_id, p_tutar, CURRENT_DATE, p_yeni_bitis, p_odeme_yontemi);

    RETURN p_yeni_bitis;
END;
$$;
