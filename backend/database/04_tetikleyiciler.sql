-- BSM211 - QR Menu Yonetim Sistemi
-- Tetikleyiciler

-- guncelleme_tarihi alanini otomatik gunceller
CREATE OR REPLACE FUNCTION fn_guncelleme_tarihi_ayarla()
RETURNS TRIGGER AS $$
BEGIN
    NEW.guncelleme_tarihi := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_restoranlar_guncelleme
    BEFORE UPDATE ON restoranlar
    FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi_ayarla();

CREATE TRIGGER trg_urunler_guncelleme
    BEFORE UPDATE ON urunler
    FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi_ayarla();

CREATE TRIGGER trg_kategoriler_guncelleme
    BEFORE UPDATE ON kategoriler
    FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi_ayarla();

CREATE TRIGGER trg_tema_ayarlari_guncelleme
    BEFORE UPDATE ON tema_ayarlari
    FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi_ayarla();

CREATE TRIGGER trg_talepler_guncelleme
    BEFORE UPDATE ON talepler
    FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi_ayarla();

-- urunun restoran_id kolonunu kategorisinden alip otomatik esitler
CREATE OR REPLACE FUNCTION fn_urun_restoran_id_senkronize()
RETURNS TRIGGER AS $$
BEGIN
    SELECT restoran_id INTO NEW.restoran_id
    FROM kategoriler WHERE id = NEW.kategori_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_urun_restoran_senkron
    BEFORE INSERT OR UPDATE OF kategori_id ON urunler
    FOR EACH ROW EXECUTE FUNCTION fn_urun_restoran_id_senkronize();

-- kampanya yayina alinirken (aktif_mi false->true) fiyatin indirim sagladigini dogrular
CREATE OR REPLACE FUNCTION fn_kampanya_indirim_dogrula()
RETURNS TRIGGER AS $$
DECLARE
    v_toplam_fiyat NUMERIC;
BEGIN
    SELECT SUM(u.fiyat * kmu.adet) INTO v_toplam_fiyat
    FROM kampanya_menu_urunleri kmu
    JOIN urunler u ON u.id = kmu.urun_id
    WHERE kmu.kampanya_id = NEW.id;

    IF v_toplam_fiyat IS NOT NULL AND NEW.kampanya_fiyati >= v_toplam_fiyat THEN
        RAISE EXCEPTION 'Kampanya fiyatı (%) ürünlerin toplam fiyatından (%) düşük olmalı',
            NEW.kampanya_fiyati, v_toplam_fiyat;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_kampanya_indirim_dogrula
    BEFORE UPDATE ON kampanya_menuleri
    FOR EACH ROW
    WHEN (NEW.aktif_mi = TRUE AND OLD.aktif_mi IS DISTINCT FROM TRUE)
    EXECUTE FUNCTION fn_kampanya_indirim_dogrula();

-- talep COZULDU/REDDEDILDI olarak isaretlenirken yanit alaninin dolu olmasini zorunlu kilar
CREATE OR REPLACE FUNCTION fn_talep_cozum_dogrula()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.durum IN ('COZULDU', 'REDDEDILDI') AND (NEW.yanit IS NULL OR length(trim(NEW.yanit)) = 0) THEN
        RAISE EXCEPTION 'Talep "%" olarak işaretlenirken yanıt girilmelidir', NEW.durum;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_talep_cozum_dogrula
    BEFORE UPDATE ON talepler
    FOR EACH ROW
    WHEN (NEW.durum IS DISTINCT FROM OLD.durum)
    EXECUTE FUNCTION fn_talep_cozum_dogrula();

-- urun fiyatinin sifir/negatif girilmesini engeller
CREATE OR REPLACE FUNCTION fn_urun_fiyat_kontrol()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.fiyat <= 0 THEN
        RAISE EXCEPTION 'Ürün fiyatı 0 veya negatif olamaz (girilen: %)', NEW.fiyat;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_urunler_fiyat_kontrol
    BEFORE INSERT OR UPDATE ON urunler
    FOR EACH ROW EXECUTE FUNCTION fn_urun_fiyat_kontrol();
