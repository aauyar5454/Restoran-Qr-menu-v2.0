// db satirlarini camelCase json'a cevirir

export function mapRestaurant(r: any) {
  if (!r) return r;
  return {
    id: String(r.id),
    name: r.ad,
    slug: r.slug,
    ownerName: r.sahip_adi,
    phone: r.telefon,
    email: r.eposta,
    ...(r.kullanici_adi !== undefined ? { username: r.kullanici_adi } : {}),
    cityId: r.sehir_id ?? null,
    districtId: r.ilce_id ?? null,
    neighborhoodId: r.mahalle_id ?? null,
    streetAddress: r.sokak_adresi ?? null,
    latitude: r.enlem ?? null,
    longitude: r.boylam ?? null,
    fullAddress: r.tam_adres ?? null,
    logoUrl: r.logo_url ?? null,
    subscriptionStart: r.abonelik_baslangic,
    subscriptionEnd: r.abonelik_bitis,
    isActive: r.aktif_mi,
    createdAt: r.olusturma_tarihi,
    updatedAt: r.guncelleme_tarihi,
  };
}

export function mapCity(c: any) {
  if (!c) return c;
  return { id: c.id, name: c.ad };
}

export function mapDistrict(d: any) {
  if (!d) return d;
  return { id: d.id, name: d.ad, cityId: d.sehir_id };
}

export function mapNeighborhood(n: any) {
  if (!n) return n;
  return { id: n.id, name: n.ad, districtId: n.ilce_id };
}

export function mapQrCode(q: any) {
  if (!q) return q;
  return {
    id: String(q.id),
    shortCode: q.kisa_kod,
    status: q.durum,
    restaurantId: q.restoran_id !== null && q.restoran_id !== undefined ? String(q.restoran_id) : null,
    createdAt: q.olusturma_tarihi,
    updatedAt: q.guncelleme_tarihi,
  };
}

export function mapCategory(c: any) {
  if (!c) return c;
  return {
    id: String(c.id),
    restaurantId: String(c.restoran_id),
    name: c.ad,
    sortOrder: c.sira,
    isActive: c.aktif_mi,
    createdAt: c.olusturma_tarihi,
    updatedAt: c.guncelleme_tarihi,
  };
}

export function mapProduct(p: any) {
  if (!p) return p;
  return {
    id: String(p.id),
    categoryId: String(p.kategori_id),
    restaurantId: String(p.restoran_id),
    name: p.ad,
    description: p.aciklama ?? null,
    price: p.fiyat,
    imageUrl: p.gorsel_url ?? null,
    calories: p.kalori ?? null,
    prepTime: p.hazirlanma_suresi ?? null,
    isAvailable: p.stokta_mi,
    sortOrder: p.sira,
    createdAt: p.olusturma_tarihi,
    updatedAt: p.guncelleme_tarihi,
  };
}

export function mapCampaign(c: any) {
  if (!c) return c;
  return {
    id: String(c.id),
    restaurantId: String(c.restoran_id),
    name: c.ad,
    campaignPrice: c.kampanya_fiyati,
    isActive: c.aktif_mi,
    createdAt: c.olusturma_tarihi,
    updatedAt: c.guncelleme_tarihi,
  };
}

export function mapCampaignItem(i: any) {
  if (!i) return i;
  return {
    id: String(i.id),
    campaignId: String(i.kampanya_id),
    productId: String(i.urun_id),
    quantity: i.adet,
  };
}

export function mapTheme(t: any) {
  if (!t) return t;
  return {
    id: String(t.id),
    restaurantId: String(t.restoran_id),
    bgColor: t.arkaplan_rengi,
    fontFamily: t.yazi_tipi,
    categoryBgColor: t.kategori_arkaplan_rengi,
    categoryTextColor: t.kategori_yazi_rengi,
    activeCategoryColor: t.aktif_kategori_rengi,
    cardBgColor: t.kart_arkaplan_rengi,
    cardBorderColor: t.kart_kenarlik_rengi,
    cardBorderRadius: t.kart_kenarlik_radius,
    productNameColor: t.urun_adi_rengi,
    descriptionColor: t.aciklama_rengi,
    priceColor: t.fiyat_rengi,
    campaignBgColor: t.kampanya_arkaplan_rengi,
    campaignBorderColor: t.kampanya_kenarlik_rengi,
    presetTheme: t.hazir_tema ?? null,
    updatedAt: t.guncelleme_tarihi,
  };
}

export function mapTalep(t: any) {
  if (!t) return t;
  return {
    id: String(t.id),
    restaurantId: String(t.restoran_id),
    subject: t.konu,
    description: t.aciklama,
    status: t.durum,
    reply: t.yanit ?? null,
    createdAt: t.olusturma_tarihi,
    updatedAt: t.guncelleme_tarihi,
    ...(t.restoran_ad !== undefined ? { restaurantName: t.restoran_ad } : {}),
  };
}

export function mapPayment(o: any) {
  if (!o) return o;
  return {
    id: String(o.id),
    restaurantId: String(o.restoran_id),
    amount: o.tutar,
    paymentDate: o.odeme_tarihi,
    periodStart: o.donem_baslangic,
    periodEnd: o.donem_bitis,
    method: o.odeme_yontemi ?? null,
  };
}

export function mapAdmin(a: any) {
  if (!a) return a;
  return {
    id: String(a.id ?? a.hesap_id),
    username: a.kullanici_adi,
    supportPhone: a.destek_telefonu ?? null,
    createdAt: a.olusturma_tarihi,
  };
}
