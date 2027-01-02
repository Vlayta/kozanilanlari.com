/* =====================================================================
   DEĞERİNİ BULUR / KOZANİLANLARI.COM
   Ana JavaScript:
   - Sahibinden.com stili hiyerarşik kategori ağacı (Marka->Seri->Model->Paket)
   - Canlı filtreleme, breadcrumb, URL senkronizasyonu, tablo/kart görünümü
   - Global Lightbox galerisi
   - İlan ekle/güncelle 4 kademeli araç seçimi & fotoğraf önizleme
   ===================================================================== */
"use strict";

const VARSAYILAN_RESIM = "/static/uploads/varsayilan_araba.jpg";
const KAYIT_URL = "/kaydol";
const MAX_FOTO = 10;

let urunler = [];
let filtrelenmisUrunler = [];
let aracKatalogu = null;
let vitrinIndex = 0;
let detayliAramaSecenekleriniYenile = null;

/* Lightbox durumu */
let lbList = [];
let lbIndex = 0;

/* Kategori meta */
const ARAC_KATEGORILER = new Set(["Otomobil", "Pickup", "Ticari"]);
const MAKINE_KATEGORILER = new Set(["Traktor", "IsMakinesi"]);

const KATEGORI_META = {
    Otomobil:   { ad: "Otomobil", ikon: "🚗", renk: "#2d6cdf", grup: "Vasıta" },
    Pickup:     { ad: "Pickup / Arazi", ikon: "🛻", renk: "#1d4ed8", grup: "Vasıta" },
    Ticari:     { ad: "Ticari / Van", ikon: "🚐", renk: "#0369a1", grup: "Vasıta" },
    Traktor:    { ad: "Traktör", ikon: "🚜", renk: "#ca8a04", grup: "Tarım & İş Makineleri" },
    IsMakinesi: { ad: "İş Makinesi / Kepçe", ikon: "🚧", renk: "#ea580c", grup: "Tarım & İş Makineleri" },
    Daire:      { ad: "Daire", ikon: "🏢", renk: "#16a34a", grup: "Emlak" },
    Ev:         { ad: "Müstakil Ev", ikon: "🏡", renk: "#0d9488", grup: "Emlak" },
    Dukkan:     { ad: "Dükkan / İş Yeri", ikon: "🏪", renk: "#d97706", grup: "Emlak" },
    Arsa:       { ad: "Arsa", ikon: "🌍", renk: "#7c3aed", grup: "Emlak" },
    Tarla:      { ad: "Tarla", ikon: "🌾", renk: "#15803d", grup: "Emlak" },
};

/* =====================================================================
   YARDIMCILAR
   ===================================================================== */
function esc(val) {
    return String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function kategoriNormalize(k) {
    const v = String(k || "").trim();
    if (["Dükkan", "Dükkan/İşyeri", "Dukkan/İşyeri", "İşyeri", "Isyeri"].includes(v)) {
        return "Dukkan";
    }
    if (["Pikap"].includes(v)) return "Pickup";
    if (["Traktör"].includes(v)) return "Traktor";
    if (["İş Makinesi", "İş Makineleri", "Kepçe"].includes(v)) return "IsMakinesi";
    return v;
}

function kategoriBilgi(k) {
    const norm = kategoriNormalize(k);
    return KATEGORI_META[norm] || { ad: norm || "İlan", ikon: "📋", renk: "#475569", grup: "Diğer" };
}

function trLower(s) {
    return String(s ?? "").toLocaleLowerCase("tr-TR").trim();
}

function sayiFormatla(v) {
    if (v === null || v === undefined || String(v).trim() === "") return "-";
    let n = Number(v);
    if (!Number.isFinite(n)) {
        n = Number(String(v).replace(/\./g, "").replace(",", "."));
    }
    if (!Number.isFinite(n)) return "-";
    return n.toLocaleString("tr-TR");
}

function fiyatFormatla(v) {
    const s = sayiFormatla(v);
    return s === "-" ? "Fiyat Yok" : `${s} TL`;
}

function ilanDeger(ilan, alan) {
    if (!ilan) return "";
    if (ilan[alan] !== undefined && ilan[alan] !== null && String(ilan[alan]).trim() !== "") {
        return ilan[alan];
    }
    if (ilan.detay && ilan.detay[alan] !== undefined && ilan.detay[alan] !== null && String(ilan.detay[alan]).trim() !== "") {
        return ilan.detay[alan];
    }
    return "";
}

function ilanKapak(ilan) {
    if (!ilan) return VARSAYILAN_RESIM;
    if (ilan.resim_url) return ilan.resim_url;
    if (Array.isArray(ilan.resimler_liste) && ilan.resimler_liste.length > 0) {
        return ilan.resimler_liste[0].url || VARSAYILAN_RESIM;
    }
    return VARSAYILAN_RESIM;
}

function ilanResimUrlleri(ilan) {
    if (!ilan || !Array.isArray(ilan.resimler_liste)) return [ilanKapak(ilan)];
    const urls = ilan.resimler_liste.map((r) => r && r.url).filter(Boolean);
    return urls.length > 0 ? urls : [ilanKapak(ilan)];
}

function telefonTemizle(tel) {
    let n = String(tel || "").replace(/\D/g, "");
    if (!n) return "";
    if (n.startsWith("00")) n = n.slice(2);
    if (n.startsWith("0") && n.length === 11) return "90" + n.slice(1);
    if (n.startsWith("90") && n.length === 12) return n;
    if (n.length === 10) return "90" + n;
    return n;
}

function whatsappUrl(ilan) {
    const tel = telefonTemizle(ilan.telefon || ilan.musteri_telefon);
    if (!tel) return "";
    const msg = `Merhaba, ${ilan.ilan_kodu || ""} kodlu "${ilan.baslik || "ilan"}" ilanınız hakkında bilgi almak istiyorum.\n\n${window.location.origin}/ilan/${ilan.id}`;
    return `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;
}

function uyeGirisli() {
    return document.body.dataset.uyeGiris === "1" || (typeof UYE_GIRIS_YAPTI_MI !== "undefined" && UYE_GIRIS_YAPTI_MI === true);
}

function whatsappButonuHtml(ilan, kompakt = false) {
    if (!uyeGirisli()) {
        return `<a href="${KAYIT_URL}" class="btn btn-outline btn-sm" onclick="event.stopPropagation();" title="İletişim için kayıt olun">🔐 ${kompakt ? "İletişim" : "İletişim için kaydol"}</a>`;
    }
    const url = whatsappUrl(ilan);
    if (!url) {
        return `<span class="badge badge-neutral">Tel yok</span>`;
    }
    return `<a href="${url}" class="btn btn-wp btn-sm" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();">💬 WhatsApp</a>`;
}

function ilanHasarliMi(ilan) {
    if (!ARAC_KATEGORILER.has(kategoriNormalize(ilan.kategori))) return false;
    return (
        Number(ilanDeger(ilan, "degisen") || 0) === 1 ||
        Number(ilanDeger(ilan, "boya") || 0) === 1 ||
        Number(ilanDeger(ilan, "tramer") || 0) === 1 ||
        Number(ilanDeger(ilan, "agir_hasar") || 0) === 1
    );
}

function rozetHtml(ilan) {
    const kat = kategoriNormalize(ilan.kategori);
    if (ARAC_KATEGORILER.has(kat)) {
        if (Number(ilanDeger(ilan, "agir_hasar") || 0) === 1) {
            return `<span class="badge badge-danger">Ağır Hasar</span>`;
        }
        return ilanHasarliMi(ilan)
            ? `<span class="badge badge-warning">Hasarlı / Boyalı</span>`
            : `<span class="badge badge-success">Hatasız</span>`;
    }
    if (MAKINE_KATEGORILER.has(kat)) {
        const d = ilanDeger(ilan, "makine_durum") || ilanDeger(ilan, "durum") || "İkinci El";
        return `<span class="badge badge-neutral">${esc(d)}</span>`;
    }
    const kredi = Number(ilanDeger(ilan, "kredi_uygun") || 0) === 1;
    return kredi
        ? `<span class="badge badge-success">Krediye Uygun</span>`
        : "";
}

function aracSeriGoster(ilan) {
    // Legacy uyumluluk: eski ilanlarda seri boş, model alanında "Fiorino" gibi değer olabiliyor
    const seri = String(ilanDeger(ilan, "seri") || "").trim();
    const model = String(ilanDeger(ilan, "model") || "").trim();
    return seri || model;
}

function aracAltModelGoster(ilan) {
    const seri = String(ilanDeger(ilan, "seri") || "").trim();
    const model = String(ilanDeger(ilan, "model") || "").trim();
    return seri ? model : "";
}

function aracEslesiyorMu(ilan, state) {
    if (state.marka && trLower(ilanDeger(ilan, "marka")) !== trLower(state.marka)) return false;
    if (state.seri) {
        const iSeri = trLower(ilanDeger(ilan, "seri"));
        const iModel = trLower(ilanDeger(ilan, "model"));
        const target = trLower(state.seri);
        if (iSeri !== target && !(!iSeri && iModel === target)) return false;
    }
    if (state.model) {
        const iModel = trLower(ilanDeger(ilan, "model"));
        if (iModel !== trLower(state.model)) return false;
    }
    if (state.paket) {
        const iPaket = trLower(ilanDeger(ilan, "paket"));
        if (iPaket !== trLower(state.paket)) return false;
    }
    return true;
}

function teknikOzet(ilan) {
    const kat = kategoriNormalize(ilan.kategori);
    const parcalar = [];
    if (ARAC_KATEGORILER.has(kat)) {
        const marka = ilanDeger(ilan, "marka");
        const seri = aracSeriGoster(ilan);
        const alt = aracAltModelGoster(ilan);
        const paket = ilanDeger(ilan, "paket");
        const isim = [marka, seri, alt, paket].filter(Boolean).join(" ");
        if (isim) parcalar.push(isim);
        const yil = ilanDeger(ilan, "yil");
        if (yil) parcalar.push(String(yil));
        const km = ilanDeger(ilan, "km");
        if (km !== "") parcalar.push(`${sayiFormatla(km)} km`);
        const yakit = ilanDeger(ilan, "yakit");
        if (yakit) parcalar.push(yakit);
        const vites = ilanDeger(ilan, "vites");
        if (vites) parcalar.push(vites);
    } else if (MAKINE_KATEGORILER.has(kat)) {
        const alt = ilanDeger(ilan, "alt_kategori");
        if (alt) parcalar.push(alt);
        const marka = ilanDeger(ilan, "marka");
        const model = ilanDeger(ilan, "model");
        if (marka || model) parcalar.push([marka, model].filter(Boolean).join(" "));
        const yil = ilanDeger(ilan, "yil");
        if (yil) parcalar.push(String(yil));
        const saat = ilanDeger(ilan, "calisma_saati");
        if (saat !== "") parcalar.push(`${sayiFormatla(saat)} saat`);
        const guc = ilanDeger(ilan, "motor_gucu");
        if (guc) parcalar.push(guc);
    } else if (kat === "Daire" || kat === "Ev") {
        const durum = ilanDeger(ilan, "ilan_durumu");
        if (durum) parcalar.push(durum);
        const m2 = ilanDeger(ilan, "metrekare");
        if (m2 !== "") parcalar.push(`${sayiFormatla(m2)} m²`);
        const oda = ilanDeger(ilan, "oda_sayisi");
        if (oda) parcalar.push(oda);
        const katBilgi = ilanDeger(ilan, "bulundugu_kat");
        if (katBilgi) parcalar.push(katBilgi);
        const isitma = ilanDeger(ilan, "isitma");
        if (isitma) parcalar.push(isitma);
    } else if (kat === "Dukkan") {
        const durum = ilanDeger(ilan, "isyeri_ilan_durumu") || ilanDeger(ilan, "ilan_durumu");
        if (durum) parcalar.push(durum);
        const tip = ilanDeger(ilan, "isyeri_tipi");
        if (tip) parcalar.push(tip);
        const m2 = ilanDeger(ilan, "isyeri_metrekare") || ilanDeger(ilan, "metrekare");
        if (m2 !== "") parcalar.push(`${sayiFormatla(m2)} m²`);
        const oda = ilanDeger(ilan, "isyeri_oda_sayisi") || ilanDeger(ilan, "oda_sayisi");
        if (oda) parcalar.push(`${oda} Bölüm`);
    } else if (kat === "Arsa" || kat === "Tarla") {
        const durum = ilanDeger(ilan, "arsa_ilan_durumu") || ilanDeger(ilan, "ilan_durumu");
        if (durum) parcalar.push(durum);
        const m2 = ilanDeger(ilan, "arsa_metrekare") || ilanDeger(ilan, "metrekare");
        if (m2 !== "") parcalar.push(`${sayiFormatla(m2)} m²`);
        const imar = ilanDeger(ilan, "imar_durumu");
        if (kat === "Arsa" && imar) parcalar.push(imar);
        const ada = ilanDeger(ilan, "ada_no");
        const parsel = ilanDeger(ilan, "parsel_no");
        if (ada || parsel) parcalar.push(`Ada ${ada || "-"} / Parsel ${parsel || "-"}`);
    }
    return parcalar.slice(0, 5).join(" • ");
}

/* =====================================================================
   GLOBAL LIGHTBOX
   ===================================================================== */
function lightboxGoster() {
    const modal = document.getElementById("pazarLightbox");
    const img = document.getElementById("lightboxGorsel");
    const counter = document.getElementById("lightboxCounter");
    const prev = document.getElementById("lightboxPrev");
    const next = document.getElementById("lightboxNext");
    if (!modal || !img || lbList.length === 0) return;

    img.src = lbList[lbIndex];
    img.onerror = function () { this.onerror = null; this.src = VARSAYILAN_RESIM; };
    modal.classList.add("open");
    document.body.style.overflow = "hidden";

    if (counter) {
        counter.textContent = lbList.length > 1 ? `${lbIndex + 1} / ${lbList.length}` : "";
        counter.style.display = lbList.length > 1 ? "block" : "none";
    }
    if (prev) prev.style.display = lbList.length > 1 ? "inline-flex" : "none";
    if (next) next.style.display = lbList.length > 1 ? "inline-flex" : "none";
}

function lightboxAc(src, liste = null) {
    if (Array.isArray(liste) && liste.length > 0) {
        lbList = liste.filter(Boolean);
    } else if (Array.isArray(window.DETAY_RESIMLERI) && window.DETAY_RESIMLERI.length > 0) {
        lbList = window.DETAY_RESIMLERI.filter(Boolean);
    } else {
        lbList = src ? [src] : [];
    }
    const idx = lbList.indexOf(src);
    lbIndex = idx >= 0 ? idx : 0;
    lightboxGoster();
}

function lightboxKapat() {
    const modal = document.getElementById("pazarLightbox");
    if (modal) modal.classList.remove("open");
    document.body.style.overflow = "";
}

function lightboxGez(yon) {
    if (lbList.length <= 1) return;
    lbIndex = (lbIndex + yon + lbList.length) % lbList.length;
    lightboxGoster();
}

document.addEventListener("keydown", function (e) {
    const modal = document.getElementById("pazarLightbox");
    if (!modal || !modal.classList.contains("open")) return;
    if (e.key === "Escape") lightboxKapat();
    if (e.key === "ArrowLeft") lightboxGez(-1);
    if (e.key === "ArrowRight") lightboxGez(1);
});

document.addEventListener("click", function (e) {
    const modal = document.getElementById("pazarLightbox");
    if (modal && e.target === modal) lightboxKapat();
});

/* Detay küçük resim değiştir */
function detayResimDegistir(el) {
    const ana = document.getElementById("anaDetayGorsel");
    if (!ana || !el) return;
    ana.src = el.dataset.resimUrl || el.src;
    document.querySelectorAll(".detail-thumbs img").forEach((img) => img.classList.remove("active"));
    el.classList.add("active");
}

/* =====================================================================
   ARAÇ KATALOĞU YÜKLEME
   ===================================================================== */
async function katalogYukle() {
    if (aracKatalogu) return aracKatalogu;
    try {
        const res = await fetch("/api/arac/katalog", { cache: "force-cache" });
        if (!res.ok) throw new Error("Katalog alınamadı");
        aracKatalogu = await res.json();
    } catch (err) {
        console.warn("Araç kataloğu yüklenemedi:", err);
        aracKatalogu = {};
    }
    return aracKatalogu;
}

/* =====================================================================
   ANA SAYFA: FİLTRE DURUMU + URL SENKRONİZASYONU
   ===================================================================== */
const filtreState = {
    kategori: "",
    marka: "",
    seri: "",
    model: "",
    paket: "",
    durum: "",
    alt: "", // oda sayısı / işyeri tipi / imar durumu
    q: "",
    min_fiyat: "",
    max_fiyat: "",
    min_yil: "",
    max_yil: "",
    min_km: "",
    max_km: "",
    yakit: "",
    vites: "",
    kasa: "",
    hasar: "",
    min_m2: "",
    max_m2: "",
    sehir: "",
    ilce: "",
    kimden: "",
    cekis: "",
    renk: "",
    min_saat: "",
    max_saat: "",
    min_hp: "",
    makine_model: "",
    lastik: "",
    oda: "",
    isitma: "",
    min_bina_yasi: "",
    max_bina_yasi: "",
    bulundugu_kat: "",
    toplam_kat: "",
    esyali: "",
    isyeri_tipi: "",
    imar: "",
    ada_no: "",
    parsel_no: "",
    tapu: "",
    kredi: false,
    takas: false,
    sira: "varsayilan",
    gorunum: "liste",
    sadeceDolu: false,
    agacAra: "",
};

function urlStateOku() {
    const sp = new URLSearchParams(window.location.search);
    filtreState.kategori = kategoriNormalize(sp.get("kategori") || "");
    filtreState.marka = sp.get("marka") || "";
    filtreState.seri = sp.get("seri") || "";
    filtreState.model = sp.get("model") || "";
    filtreState.paket = sp.get("paket") || "";
    filtreState.durum = sp.get("durum") || "";
    filtreState.alt = sp.get("alt") || "";
    filtreState.q = sp.get("q") || "";
    filtreState.min_fiyat = sp.get("min_fiyat") || "";
    filtreState.max_fiyat = sp.get("max_fiyat") || "";
    filtreState.min_yil = sp.get("min_yil") || "";
    filtreState.max_yil = sp.get("max_yil") || "";
    filtreState.min_km = sp.get("min_km") || "";
    filtreState.max_km = sp.get("max_km") || "";
    filtreState.yakit = sp.get("yakit") || "";
    filtreState.vites = sp.get("vites") || "";
    filtreState.kasa = sp.get("kasa") || "";
    filtreState.hasar = sp.get("hasar") || "";
    filtreState.min_m2 = sp.get("min_m2") || "";
    filtreState.max_m2 = sp.get("max_m2") || "";
    [
        "sehir", "ilce", "kimden", "cekis", "renk", "min_saat", "max_saat",
        "min_hp", "makine_model", "lastik", "oda", "min_bina_yasi",
        "max_bina_yasi", "bulundugu_kat", "toplam_kat", "esyali", "isitma",
        "isyeri_tipi", "imar", "ada_no", "parsel_no", "tapu",
    ].forEach((key) => { filtreState[key] = sp.get(key) || ""; });
    filtreState.kredi = sp.get("kredi") === "1";
    filtreState.takas = sp.get("takas") === "1";
    filtreState.sira = sp.get("sira") || "varsayilan";
    filtreState.gorunum = sp.get("gorunum") === "kart" ? "kart" : "liste";
}

function urlStateYaz() {
    const sp = new URLSearchParams();
    ["kategori", "marka", "seri", "model", "paket", "durum", "alt", "q",
     "min_fiyat", "max_fiyat", "min_yil", "max_yil", "min_km", "max_km",
     "yakit", "vites", "kasa", "hasar", "min_m2", "max_m2",
     "sehir", "ilce", "kimden", "cekis", "renk", "min_saat", "max_saat",
     "min_hp", "makine_model", "lastik", "oda", "min_bina_yasi",
     "max_bina_yasi", "bulundugu_kat", "toplam_kat", "esyali", "isitma",
     "isyeri_tipi", "imar", "ada_no", "parsel_no", "tapu"].forEach((k) => {
        if (filtreState[k]) sp.set(k, filtreState[k]);
    });
    if (filtreState.kredi) sp.set("kredi", "1");
    if (filtreState.takas) sp.set("takas", "1");
    if (filtreState.sira && filtreState.sira !== "varsayilan") sp.set("sira", filtreState.sira);
    if (filtreState.gorunum && filtreState.gorunum !== "liste") sp.set("gorunum", filtreState.gorunum);

    const qs = sp.toString();
    const yeniUrl = window.location.pathname + (qs ? "?" + qs : "");
    window.history.replaceState(null, "", yeniUrl);
}

/* Birim filtreleme yardımcıları */
function aramaMetni(ilan) {
    const alanlar = [
        ilan.baslik, ilan.ilan_kodu, ilan.kategori, ilan.aciklama, ilan.ilan_sahibi,
        ilanDeger(ilan, "marka"), ilanDeger(ilan, "seri"), ilanDeger(ilan, "model"), ilanDeger(ilan, "paket"),
        ilanDeger(ilan, "yil"), ilanDeger(ilan, "yakit"), ilanDeger(ilan, "vites"),
        ilanDeger(ilan, "kasa_tipi"), ilanDeger(ilan, "renk"),
        ilanDeger(ilan, "emlak_tipi"), ilanDeger(ilan, "ilan_durumu"), ilanDeger(ilan, "oda_sayisi"),
        ilanDeger(ilan, "isitma"), ilanDeger(ilan, "isyeri_tipi"),
        ilanDeger(ilan, "imar_durumu"), ilanDeger(ilan, "ada_no"), ilanDeger(ilan, "parsel_no"),
    ];
    return trLower(alanlar.filter((x) => x !== null && x !== undefined && String(x).trim() !== "").join(" "));
}

function sayiAraliginda(deger, min, max) {
    if ((min !== "" || max !== "") && (deger === null || deger === undefined || String(deger).trim() === "")) return false;
    const sayi = Number(deger);
    if (min !== "" && (!Number.isFinite(sayi) || sayi < Number(min))) return false;
    if (max !== "" && (!Number.isFinite(sayi) || sayi > Number(max))) return false;
    return true;
}

function degerIceriyorMu(deger, aranan) {
    return trLower(deger).includes(trLower(aranan));
}

function ilanFiltreUyumu(ilan, state) {
    const kat = kategoriNormalize(ilan.kategori);
    if (state.kategori && kat !== state.kategori) return false;

    if (ARAC_KATEGORILER.has(kat)) {
        if (!aracEslesiyorMu(ilan, state)) return false;
    } else if (MAKINE_KATEGORILER.has(kat)) {
        if (state.marka && trLower(ilanDeger(ilan, "marka")) !== trLower(state.marka)) return false;
        if (state.seri && trLower(ilanDeger(ilan, "alt_kategori")) !== trLower(state.seri)) return false;
        if (state.model && !trLower(ilanDeger(ilan, "model")).includes(trLower(state.model))) return false;
        if (state.makine_model && !degerIceriyorMu(ilanDeger(ilan, "model"), state.makine_model)) return false;
    } else if (state.marka || state.seri || state.model || state.paket) {
        return false;
    }

    if (state.sehir && trLower(ilan.sehir) !== trLower(state.sehir)) return false;
    if (state.ilce && trLower(ilan.ilce) !== trLower(state.ilce)) return false;

    if (state.kimden) {
        const kimden = [
            ilanDeger(ilan, "kimden"),
            ilanDeger(ilan, "satici_tipi"),
            ilanDeger(ilan, "ilan_sahibi"),
        ].filter(Boolean).join(" ");
        if (state.kimden === "Emlak Ofisinden") {
            if (!degerIceriyorMu(kimden, "emlak") && !degerIceriyorMu(kimden, "ofis")) return false;
        } else if (!degerIceriyorMu(kimden, state.kimden)) {
            return false;
        }
    }

    if (state.durum) {
        const iDurum = ilanDeger(ilan, "ilan_durumu") || ilanDeger(ilan, "isyeri_ilan_durumu") || ilanDeger(ilan, "arsa_ilan_durumu");
        if (trLower(iDurum) !== trLower(state.durum)) return false;
    }

    if (state.alt) {
        let iAlt = "";
        if (kat === "Daire" || kat === "Ev") iAlt = ilanDeger(ilan, "oda_sayisi");
        else if (kat === "Dukkan") iAlt = ilanDeger(ilan, "isyeri_tipi");
        else if (kat === "Arsa") iAlt = ilanDeger(ilan, "imar_durumu");
        if (trLower(iAlt) !== trLower(state.alt)) return false;
    }

    if (state.q) {
        const kelimeler = trLower(state.q).split(/\s+/).filter(Boolean);
        const metin = aramaMetni(ilan);
        if (!kelimeler.every((kel) => metin.includes(kel))) return false;
    }

    const fiyat = Number(ilan.fiyat || 0);
    if (state.min_fiyat !== "" && Number.isFinite(Number(state.min_fiyat)) && fiyat < Number(state.min_fiyat)) return false;
    if (state.max_fiyat !== "" && Number.isFinite(Number(state.max_fiyat)) && fiyat > Number(state.max_fiyat)) return false;

    if (ARAC_KATEGORILER.has(kat)) {
        const yil = Number(ilanDeger(ilan, "yil") || 0);
        if (state.min_yil !== "" && yil < Number(state.min_yil)) return false;
        if (state.max_yil !== "" && yil > Number(state.max_yil)) return false;

        const km = Number(ilanDeger(ilan, "km") || 0);
        if (state.min_km !== "" && km < Number(state.min_km)) return false;
        if (state.max_km !== "" && km > Number(state.max_km)) return false;

        if (state.yakit && trLower(ilanDeger(ilan, "yakit")) !== trLower(state.yakit)) return false;
        if (state.vites && trLower(ilanDeger(ilan, "vites")) !== trLower(state.vites)) return false;
        if (state.kasa && trLower(ilanDeger(ilan, "kasa_tipi")) !== trLower(state.kasa)) return false;

        if (state.hasar === "hatasiz" && ilanHasarliMi(ilan)) return false;
        if (state.hasar === "kazali" && !ilanHasarliMi(ilan)) return false;
        if (state.hasar === "boyali" && Number(ilanDeger(ilan, "boya") || 0) !== 1) return false;
        if (state.hasar === "degisen" && Number(ilanDeger(ilan, "degisen") || 0) !== 1) return false;
        if (state.cekis && !degerIceriyorMu(ilanDeger(ilan, "cekis"), state.cekis)) return false;
        if (state.renk && !degerIceriyorMu(ilanDeger(ilan, "renk"), state.renk)) return false;
    } else if (ARAC_KATEGORILER.has(state.kategori)) {
        return false;
    }

    if (MAKINE_KATEGORILER.has(kat)) {
        if (!sayiAraliginda(ilanDeger(ilan, "yil"), state.min_yil, state.max_yil)) return false;
        if (!sayiAraliginda(ilanDeger(ilan, "calisma_saati"), state.min_saat, state.max_saat)) return false;
        if (state.min_hp) {
            const hpMetni = String(ilanDeger(ilan, "motor_gucu") || "").match(/\d+(?:[.,]\d+)?/);
            const hp = hpMetni ? Number(hpMetni[0].replace(",", ".")) : NaN;
            if (!Number.isFinite(hp) || hp < Number(state.min_hp)) return false;
        }
        if (state.lastik && !degerIceriyorMu(ilanDeger(ilan, "lastik_durumu"), state.lastik)) return false;
    }

    if (kat === "Daire" || kat === "Ev" || kat === "Dukkan" || kat === "Arsa" || kat === "Tarla") {
        const m2Alan = kat === "Dukkan" ? "isyeri_metrekare" : (kat === "Arsa" || kat === "Tarla" ? "arsa_metrekare" : "metrekare");
        const m2 = ilanDeger(ilan, m2Alan);
        if (!sayiAraliginda(m2, state.min_m2, state.max_m2)) return false;

        if (kat === "Daire" || kat === "Ev" || kat === "Dukkan") {
            const binaYasi = kat === "Dukkan" ? ilanDeger(ilan, "isyeri_bina_yasi") : ilanDeger(ilan, "bina_yasi");
            if (!sayiAraliginda(binaYasi, state.min_bina_yasi, state.max_bina_yasi)) return false;
            if (state.bulundugu_kat) {
                const katDegeri = kat === "Dukkan" ? ilanDeger(ilan, "isyeri_kat") : ilanDeger(ilan, "bulundugu_kat");
                if (!degerIceriyorMu(katDegeri, state.bulundugu_kat)) return false;
            }
            if (state.toplam_kat) {
                const katSayisi = kat === "Dukkan" ? ilanDeger(ilan, "isyeri_toplam_kat") : ilanDeger(ilan, "toplam_kat");
                if (Number(katSayisi) !== Number(state.toplam_kat)) return false;
            }
            if (state.oda) {
                const oda = kat === "Dukkan" ? ilanDeger(ilan, "isyeri_oda_sayisi") : ilanDeger(ilan, "oda_sayisi");
                if (trLower(oda) !== trLower(state.oda)) return false;
            }
            if (state.isyeri_tipi && !degerIceriyorMu(ilanDeger(ilan, "isyeri_tipi"), state.isyeri_tipi)) return false;
            if (state.isitma && !degerIceriyorMu(kat === "Dukkan" ? ilanDeger(ilan, "isyeri_isitma") : ilanDeger(ilan, "isitma"), state.isitma)) return false;
            if (state.esyali !== "") {
                const esyali = ilanDeger(ilan, "esyali");
                if (esyali === "" || Number(esyali) !== Number(state.esyali)) return false;
            }
        }

        if (state.imar && !degerIceriyorMu(ilanDeger(ilan, "imar_durumu"), state.imar)) return false;
        if (state.ada_no && !degerIceriyorMu(ilanDeger(ilan, "ada_no"), state.ada_no)) return false;
        if (state.parsel_no && !degerIceriyorMu(ilanDeger(ilan, "parsel_no"), state.parsel_no)) return false;
        if (state.tapu) {
            const tapu = ilanDeger(ilan, kat === "Dukkan" ? "isyeri_tapu_durumu" : (kat === "Arsa" || kat === "Tarla" ? "arsa_tapu_durumu" : "tapu_durumu"));
            if (!degerIceriyorMu(tapu, state.tapu)) return false;
        }
    }

    if (state.kredi && Number(ilanDeger(ilan, "kredi_uygun") || 0) !== 1) return false;
    if (state.takas && Number(ilanDeger(ilan, "takas") || 0) !== 1) return false;

    return true;
}

/* =====================================================================
   ANA SAYFA: KATEGORİ AĞACI & HIZLI ALT KATEGORİ ŞERİDİ
   ===================================================================== */
function sayimBul(pred) {
    let n = 0;
    for (const i of urunler) if (pred(i)) n++;
    return n;
}

function birlesikMarkalar() {
    const set = new Set(Object.keys(aracKatalogu || {}));
    for (const i of urunler) {
        if (kategoriNormalize(i.kategori) === "Otomobil") {
            const m = String(ilanDeger(i, "marka") || "").trim();
            if (m) set.add(m);
        }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
}

function birlesikSeriler(marka) {
    const set = new Set(Object.keys((aracKatalogu && aracKatalogu[marka]) || {}));
    for (const i of urunler) {
        if (kategoriNormalize(i.kategori) === "Otomobil" && trLower(ilanDeger(i, "marka")) === trLower(marka)) {
            const s = aracSeriGoster(i);
            if (s) set.add(s);
        }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
}

function birlesikModeller(marka, seri) {
    const katSeri = (aracKatalogu && aracKatalogu[marka] && aracKatalogu[marka][seri]) || {};
    const set = new Set(Object.keys(katSeri));
    for (const i of urunler) {
        if (kategoriNormalize(i.kategori) === "Otomobil" && trLower(ilanDeger(i, "marka")) === trLower(marka)) {
            const s = aracSeriGoster(i);
            const m = aracAltModelGoster(i);
            if (trLower(s) === trLower(seri) && m) set.add(m);
        }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
}

function birlesikPaketler(marka, seri, model) {
    const katMotor = (aracKatalogu && aracKatalogu[marka] && aracKatalogu[marka][seri] && aracKatalogu[marka][seri][model]) || {};
    const set = new Set((katMotor.paketler || []).map((p) => p.ad));
    for (const i of urunler) {
        if (
            kategoriNormalize(i.kategori) === "Otomobil" &&
            trLower(ilanDeger(i, "marka")) === trLower(marka) &&
            trLower(aracSeriGoster(i)) === trLower(seri) &&
            trLower(ilanDeger(i, "model")) === trLower(model)
        ) {
            const p = String(ilanDeger(i, "paket") || "").trim();
            if (p) set.add(p);
        }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
}

function emlakAltSecenekleri(kat) {
    if (kat === "Daire" || kat === "Ev") return ["1+0", "1+1", "2+1", "3+1", "4+1", "5+1", "6+1"];
    if (kat === "Dukkan") return ["Dükkan", "Mağaza", "Ofis", "Depo", "Atölye", "İmalathane"];
    if (kat === "Arsa") return ["Konut İmar", "Ticari İmar", "Sanayi İmar", "Tarla", "Zeytinlik", "Bağ", "Bahçe", "Diğer"];
    return [];
}

function kategoriSecimUygula(patch) {
    Object.assign(filtreState, patch);
    filtreState.agacAra = "";
    senkronizeFiltreInputlari();
    if (detayliAramaSecenekleriniYenile) detayliAramaSecenekleriniYenile();
    tumunuUygula();
}

function detayFiltreAlanlariniGuncelle() {
    const kategori = kategoriNormalize(filtreState.kategori);
    document.querySelectorAll("#sidebarFilterForm [data-da-show]").forEach((alan) => {
        const kategoriler = alan.dataset.daShow.split(",").map((ad) => ad.trim());
        const gorunur = kategoriler.includes("all") || kategoriler.includes(kategori);
        alan.style.display = gorunur ? "" : "none";
    });
}

function detayAkordiyonAnimasyonlariniKur() {
    document.querySelectorAll("#sidebarFilterForm .da-acc > summary").forEach((summary) => {
        summary.addEventListener("click", (event) => {
            event.preventDefault();
            const details = summary.parentElement;
            const body = details && details.querySelector(".da-acc-body");
            if (!(details instanceof HTMLDetailsElement) || !body) return;
            if (body.dataset.animating === "1") return;

            body.dataset.animating = "1";
            body.style.overflow = "hidden";
            body.style.boxSizing = "border-box";
            body.style.transition = "height 180ms ease, opacity 180ms ease";

            const tamamla = (hedefAcik) => (transitionEvent) => {
                if (transitionEvent.propertyName !== "height") return;
                body.removeEventListener("transitionend", tamamlaListener);
                details.open = hedefAcik;
                body.style.height = "";
                body.style.opacity = "";
                body.style.overflow = "";
                body.style.boxSizing = "";
                body.style.transition = "";
                delete body.dataset.animating;
            };
            let tamamlaListener;

            if (details.open) {
                body.style.height = `${body.scrollHeight}px`;
                body.style.opacity = "1";
                body.offsetHeight;
                body.style.height = "0px";
                body.style.opacity = "0";
                tamamlaListener = tamamla(false);
                body.addEventListener("transitionend", tamamlaListener);
            } else {
                details.open = true;
                body.style.height = "0px";
                body.style.opacity = "0";
                body.offsetHeight;
                body.style.height = `${body.scrollHeight}px`;
                body.style.opacity = "1";
                tamamlaListener = tamamla(true);
                body.addEventListener("transitionend", tamamlaListener);
            }
        });
    });
}

function konumSecenekleriniDoldur() {
    const sehirEl = document.getElementById("fSehir");
    const ilceEl = document.getElementById("fIlce");
    if (!sehirEl || !ilceEl) return;

    const oncekiIl = filtreState.sehir;
    const sehirler = Array.from(new Set(urunler.map((ilan) => String(ilan.sehir || "").trim()).filter(Boolean)))
        .sort((a, b) => a.localeCompare(b, "tr"));
    sehirEl.innerHTML = `<option value="">Tüm İller</option>` + sehirler.map((sehir) => `<option value="${esc(sehir)}">${esc(sehir)}</option>`).join("");
    sehirEl.value = sehirler.includes(oncekiIl) ? oncekiIl : "";

    const ilceDoldur = (secilenIlce) => {
        const ilceler = Array.from(new Set(urunler
            .filter((ilan) => !sehirEl.value || trLower(ilan.sehir) === trLower(sehirEl.value))
            .map((ilan) => String(ilan.ilce || "").trim())
            .filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, "tr"));
        ilceEl.innerHTML = `<option value="">Tüm İlçeler</option>` + ilceler.map((ilce) => `<option value="${esc(ilce)}">${esc(ilce)}</option>`).join("");
        ilceEl.value = ilceler.includes(secilenIlce) ? secilenIlce : "";
        filtreState.ilce = ilceEl.value;
    };

    ilceDoldur(filtreState.ilce);
    sehirEl.onchange = () => {
        filtreState.sehir = sehirEl.value;
        ilceDoldur("");
        tumunuUygula();
    };
    ilceEl.onchange = () => {
        filtreState.ilce = ilceEl.value;
        tumunuUygula();
    };
}

function kategoriAgaciniCiz() {
    const el = document.getElementById("kategoriAgaci");
    const quickBar = document.getElementById("quickSubcatBar");
    if (!el) return;

    const st = filtreState;
    const ara = trLower(st.agacAra);
    let html = "";
    let quickTitle = "";
    let quickItems = [];

    const ekleQuick = (label, count, patch) => {
        if (st.sadeceDolu && count === 0) return;
        quickItems.push({ label, count, patch });
    };

    const filtreSatiri = (placeholder) => `
        <div class="cat-tree-filter-box">
            <input type="text" id="agacAraInput" value="${esc(st.agacAra)}" placeholder="${esc(placeholder)}">
        </div>
    `;

    // Seviye 0: Tüm kategoriler
    if (!st.kategori) {
        const toplam = urunler.length;
        html += `<button type="button" class="cat-tree-item active has-items" data-patch='{"kategori":"","marka":"","seri":"","model":"","paket":"","durum":"","alt":""}'>
            <span class="cat-tree-item-label">📋 Tüm İlanlar</span>
            <span class="cat-tree-count">(${toplam})</span>
        </button>`;

        html += `<div class="cat-tree-divider"></div><div class="cat-tree-group-label">🚗 Vasıta</div>`;
        ["Otomobil", "Pickup", "Ticari"].forEach((k) => {
            const b = KATEGORI_META[k];
            const c = sayimBul((i) => kategoriNormalize(i.kategori) === k);
            html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ kategori: k, marka: "", seri: "", model: "", paket: "", durum: "", alt: "" }))}'>
                <span class="cat-tree-item-label">${b.ikon} ${esc(b.ad)}</span>
                <span class="cat-tree-count">(${c})</span>
            </button>`;
        });

        html += `<div class="cat-tree-divider"></div><div class="cat-tree-group-label">🚜 Tarım & İş Makineleri</div>`;
        ["Traktor", "IsMakinesi"].forEach((k) => {
            const b = KATEGORI_META[k];
            const c = sayimBul((i) => kategoriNormalize(i.kategori) === k);
            html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ kategori: k, marka: "", seri: "", model: "", paket: "", durum: "", alt: "" }))}'>
                <span class="cat-tree-item-label">${b.ikon} ${esc(b.ad)}</span>
                <span class="cat-tree-count">(${c})</span>
            </button>`;
        });

        html += `<div class="cat-tree-divider"></div><div class="cat-tree-group-label">🏠 Emlak</div>`;
        ["Daire", "Ev", "Dukkan", "Arsa", "Tarla"].forEach((k) => {
            const b = KATEGORI_META[k];
            const c = sayimBul((i) => kategoriNormalize(i.kategori) === k);
            html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ kategori: k, marka: "", seri: "", model: "", paket: "", durum: "", alt: "" }))}'>
                <span class="cat-tree-item-label">${b.ikon} ${esc(b.ad)}</span>
                <span class="cat-tree-count">(${c})</span>
            </button>`;
        });

        quickTitle = "Popüler Kategoriler ve Araç Markaları";
        ["Otomobil", "Daire", "Ev", "Dukkan", "Arsa", "Tarla"].forEach((k) => {
            ekleQuick(`${KATEGORI_META[k].ikon} ${KATEGORI_META[k].ad}`, sayimBul((i) => kategoriNormalize(i.kategori) === k), { kategori: k, marka: "", seri: "", model: "", paket: "", durum: "", alt: "" });
        });
    }
    // Otomobil / Pickup / Ticari hiyerarşisi
    else if (ARAC_KATEGORILER.has(st.kategori)) {
        // Üst geri tuşu
        if (st.paket) {
            html += `<button type="button" class="cat-tree-back" data-patch='${esc(JSON.stringify({ paket: "" }))}'>‹ ${esc(st.model)} (Paketler)</button>`;
        } else if (st.model) {
            html += `<button type="button" class="cat-tree-back" data-patch='${esc(JSON.stringify({ model: "", paket: "" }))}'>‹ ${esc(st.seri)} (Motor / Model)</button>`;
        } else if (st.seri) {
            html += `<button type="button" class="cat-tree-back" data-patch='${esc(JSON.stringify({ seri: "", model: "", paket: "" }))}'>‹ ${esc(st.marka)} (Seriler)</button>`;
        } else if (st.marka) {
            html += `<button type="button" class="cat-tree-back" data-patch='{"marka":"","seri":"","model":"","paket":""}'>‹ Otomobil (Markalar)</button>`;
        } else {
            html += `<button type="button" class="cat-tree-back" data-patch='{"kategori":"","marka":"","seri":"","model":"","paket":""}'>‹ Tüm Kategoriler</button>`;
        }

        // Seçili yol
        const yol = ["Otomobil", st.marka, st.seri, st.model, st.paket].filter(Boolean);
        html += `<div class="cat-tree-path">${yol.map((y) => `<span>${esc(y)}</span>`).join(" › ")}</div>`;

        if (!st.marka) {
            html += `<div class="cat-tree-heading">Marka Seçiniz</div>`;
            html += filtreSatiri("Marka ara...");
            const markalar = birlesikMarkalar();
            quickTitle = "Otomobil Markaları";
            for (const m of markalar) {
                if (ara && !trLower(m).includes(ara)) continue;
                const c = sayimBul((i) => kategoriNormalize(i.kategori) === "Otomobil" && trLower(ilanDeger(i, "marka")) === trLower(m));
                ekleQuick(m, c, { marka: m, seri: "", model: "", paket: "" });
                if (st.sadeceDolu && c === 0) continue;
                html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ marka: m, seri: "", model: "", paket: "" }))}'>
                    <span class="cat-tree-item-label">${esc(m)}</span>
                    <span class="cat-tree-count">(${c})</span>
                </button>`;
            }
        } else if (!st.seri) {
            html += `<div class="cat-tree-heading">${esc(st.marka)} — Seri</div>`;
            html += filtreSatiri("Seri ara...");
            const seriler = birlesikSeriler(st.marka);
            quickTitle = `${st.marka} Serileri`;
            for (const s of seriler) {
                if (ara && !trLower(s).includes(ara)) continue;
                const c = sayimBul((i) => kategoriNormalize(i.kategori) === "Otomobil" && aracEslesiyorMu(i, { marka: st.marka, seri: s }));
                ekleQuick(s, c, { seri: s, model: "", paket: "" });
                if (st.sadeceDolu && c === 0) continue;
                html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ seri: s, model: "", paket: "" }))}'>
                    <span class="cat-tree-item-label">${esc(s)}</span>
                    <span class="cat-tree-count">(${c})</span>
                </button>`;
            }
        } else if (!st.model) {
            html += `<div class="cat-tree-heading">${esc(st.marka)} ${esc(st.seri)} — Model / Motor</div>`;
            const modeller = birlesikModeller(st.marka, st.seri);
            quickTitle = `${st.marka} ${st.seri} Motor / Alt Modeller`;
            if (modeller.length === 0) {
                html += `<div style="padding:10px 12px;font-size:12px;color:#7c8798;">Bu seri için kayıtlı alt model bulunmuyor.</div>`;
            }
            for (const mo of modeller) {
                const c = sayimBul((i) => kategoriNormalize(i.kategori) === "Otomobil" && aracEslesiyorMu(i, { marka: st.marka, seri: st.seri, model: mo }));
                ekleQuick(mo, c, { model: mo, paket: "" });
                if (st.sadeceDolu && c === 0) continue;
                html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ model: mo, paket: "" }))}'>
                    <span class="cat-tree-item-label">${esc(mo)}</span>
                    <span class="cat-tree-count">(${c})</span>
                </button>`;
            }
        } else {
            html += `<div class="cat-tree-heading">${esc(st.seri)} ${esc(st.model)} — Paket / Donanım</div>`;
            const paketler = birlesikPaketler(st.marka, st.seri, st.model);
            quickTitle = `${st.marka} ${st.seri} ${st.model} Paketleri`;
            if (paketler.length === 0) {
                html += `<div style="padding:10px 12px;font-size:12px;color:#7c8798;">Bu model için kayıtlı paket bulunmuyor.</div>`;
            }
            for (const pk of paketler) {
                const c = sayimBul((i) => kategoriNormalize(i.kategori) === "Otomobil" && aracEslesiyorMu(i, { marka: st.marka, seri: st.seri, model: st.model, paket: pk }));
                ekleQuick(pk, c, { paket: pk });
                if (st.sadeceDolu && c === 0) continue;
                const aktif = trLower(st.paket) === trLower(pk) ? "active" : "";
                html += `<button type="button" class="cat-tree-item ${aktif} ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ paket: pk }))}'>
                    <span class="cat-tree-item-label">${esc(pk)}</span>
                    <span class="cat-tree-count">(${c})</span>
                </button>`;
            }
        }
    }
    // Emlak hiyerarşisi (Daire, Ev, Dukkan, Arsa, Tarla)
    else {
        const bilgi = kategoriBilgi(st.kategori);
        if (st.alt) {
            html += `<button type="button" class="cat-tree-back" data-patch='{"alt":""}'>‹ ${esc(st.durum || bilgi.ad)}</button>`;
        } else if (st.durum) {
            html += `<button type="button" class="cat-tree-back" data-patch='{"durum":"","alt":""}'>‹ ${esc(bilgi.ad)}</button>`;
        } else {
            html += `<button type="button" class="cat-tree-back" data-patch='{"kategori":"","durum":"","alt":""}'>‹ Tüm Kategoriler</button>`;
        }
        html += `<div class="cat-tree-path">${[bilgi.ad, st.durum, st.alt].filter(Boolean).map((y) => `<span>${esc(y)}</span>`).join(" › ")}</div>`;

        if (!st.durum) {
            html += `<div class="cat-tree-heading">İlan Durumu</div>`;
            quickTitle = `${bilgi.ad} — İlan Durumu`;
            ["Satılık", "Kiralık"].forEach((d) => {
                const c = sayimBul((i) => kategoriNormalize(i.kategori) === st.kategori && trLower(ilanDeger(i, "ilan_durumu") || ilanDeger(i, "isyeri_ilan_durumu") || ilanDeger(i, "arsa_ilan_durumu")) === trLower(d));
                ekleQuick(d, c, { durum: d, alt: "" });
                html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ durum: d, alt: "" }))}'>
                    <span class="cat-tree-item-label">${esc(d)}</span>
                    <span class="cat-tree-count">(${c})</span>
                </button>`;
            });
        } else {
            const altlar = emlakAltSecenekleri(st.kategori);
            if (altlar.length > 0) {
                const baslik = st.kategori === "Arsa" ? "İmar Durumu" : (st.kategori === "Dukkan" ? "İş Yeri Tipi" : "Oda Sayısı");
                html += `<div class="cat-tree-heading">${baslik}</div>`;
                quickTitle = `${st.durum} ${bilgi.ad} — ${baslik}`;
                for (const a of altlar) {
                    const c = sayimBul((i) => {
                        if (kategoriNormalize(i.kategori) !== st.kategori) return false;
                        const d = ilanDeger(i, "ilan_durumu") || ilanDeger(i, "isyeri_ilan_durumu") || ilanDeger(i, "arsa_ilan_durumu");
                        if (trLower(d) !== trLower(st.durum)) return false;
                        const v = st.kategori === "Arsa" ? ilanDeger(i, "imar_durumu") : (st.kategori === "Dukkan" ? ilanDeger(i, "isyeri_tipi") : ilanDeger(i, "oda_sayisi"));
                        return trLower(v) === trLower(a);
                    });
                    ekleQuick(a, c, { alt: a });
                    if (st.sadeceDolu && c === 0) continue;
                    const aktif = trLower(st.alt) === trLower(a) ? "active" : "";
                    html += `<button type="button" class="cat-tree-item ${aktif} ${c ? "has-items" : "zero"}" data-patch='${esc(JSON.stringify({ alt: a }))}'>
                        <span class="cat-tree-item-label">${esc(a)}</span>
                        <span class="cat-tree-count">(${c})</span>
                    </button>`;
                }
            }
        }
    }

    // Alt toggle: sadece ilanı olanlar
    el.innerHTML = html;

    el.querySelectorAll("button[data-patch]").forEach((btn) => {
        btn.addEventListener("click", function () {
            try {
                const patch = JSON.parse(this.dataset.patch);
                kategoriSecimUygula(patch);
            } catch (_) {}
        });
    });

    const araInput = document.getElementById("agacAraInput");
    if (araInput) {
        araInput.addEventListener("input", function () {
            filtreState.agacAra = this.value;
            const pos = this.selectionStart;
            kategoriAgaciniCiz();
            const yeni = document.getElementById("agacAraInput");
            if (yeni) { yeni.focus(); yeni.setSelectionRange(pos, pos); }
        });
    }

    // Sağ üst hızlı alt kategori kutusu
    if (quickBar) {
        if (quickItems.length > 0 && !(st.kategori === "Otomobil" && st.paket)) {
            quickBar.style.display = "block";
            quickBar.innerHTML = `
                <div class="quick-subcat-title">
                    <span>📂 ${esc(quickTitle)}</span>
                    <span>${quickItems.length} seçenek</span>
                </div>
                <div class="quick-subcat-grid">
                    ${quickItems.slice(0, 24).map((q) => `
                        <button type="button" class="quick-subcat-btn ${q.count ? "" : "zero"}" data-patch='${esc(JSON.stringify(q.patch))}'>
                            <span>${esc(q.label)}</span>
                            <span class="cnt">(${q.count})</span>
                        </button>
                    `).join("")}
                </div>
            `;
            quickBar.querySelectorAll("button[data-patch]").forEach((btn) => {
                btn.addEventListener("click", function () {
                    kategoriSecimUygula(JSON.parse(this.dataset.patch));
                });
            });
        } else {
            quickBar.style.display = "none";
        }
    }

    // Kategoriye özel sol filtre gruplarını göster/gizle
    const otoGrup = document.getElementById("filtreOtomobilGrup");
    const emlakGrup = document.getElementById("filtreEmlakGrup");
    if (otoGrup) otoGrup.style.display = ARAC_KATEGORILER.has(st.kategori) ? "flex" : "none";
    if (emlakGrup) emlakGrup.style.display = (st.kategori && !ARAC_KATEGORILER.has(st.kategori) && !MAKINE_KATEGORILER.has(st.kategori)) ? "flex" : "none";
}

/* Breadcrumb ve aktif filtre etiketleri */
function breadcrumbCiz() {
    const el = document.getElementById("marketBreadcrumb");
    if (!el) return;
    const st = filtreState;
    const altSecimVar = !!(st.kategori || st.marka || st.seri || st.model || st.paket || st.durum || st.alt);
    if (!altSecimVar) {
        el.innerHTML = "";
        el.style.display = "none";
    } else {
        el.style.display = "flex";
    }
    const parcalar = [{ label: "Ana Sayfa", patch: { kategori: "", marka: "", seri: "", model: "", paket: "", durum: "", alt: "", q: "" } }];

    if (st.kategori) {
        const b = kategoriBilgi(st.kategori);
        parcalar.push({ label: b.grup, patch: null });
        parcalar.push({ label: b.ad, patch: { marka: "", seri: "", model: "", paket: "", durum: "", alt: "" } });
    }
    if (ARAC_KATEGORILER.has(st.kategori)) {
        if (st.marka) parcalar.push({ label: st.marka, patch: { seri: "", model: "", paket: "" } });
        if (st.seri) parcalar.push({ label: st.seri, patch: { model: "", paket: "" } });
        if (st.model) parcalar.push({ label: st.model, patch: { paket: "" } });
        if (st.paket) parcalar.push({ label: st.paket, patch: {} });
    } else if (MAKINE_KATEGORILER.has(st.kategori)) {
        if (st.marka) parcalar.push({ label: st.marka, patch: {} });
    } else if (st.kategori) {
        if (st.durum) parcalar.push({ label: st.durum, patch: { alt: "" } });
        if (st.alt) parcalar.push({ label: st.alt, patch: {} });
    }

    if (altSecimVar) {
        el.innerHTML = parcalar.map((p, idx) => {
            const son = idx === parcalar.length - 1;
            const sep = idx > 0 ? `<span class="crumb-sep">›</span>` : "";
            if (son) return `${sep}<span class="crumb-current">${esc(p.label)}</span>`;
            if (!p.patch) return `${sep}<span>${esc(p.label)}</span>`;
            return `${sep}<a href="#" data-patch='${esc(JSON.stringify(p.patch))}'>${esc(p.label)}</a>`;
        }).join("");

        el.querySelectorAll("a[data-patch]").forEach((a) => {
            a.addEventListener("click", function (e) {
                e.preventDefault();
                kategoriSecimUygula(JSON.parse(this.dataset.patch));
            });
        });
    }

    // Aktif chip'ler
    const chipsEl = document.getElementById("activeChips");
    if (!chipsEl) return;
    const chips = [];
    const ekle = (label, patch) => chips.push({ label, patch });
    if (st.q) ekle(`Arama: "${st.q}"`, { q: "" });
    if (st.min_fiyat || st.max_fiyat) ekle(`Fiyat: ${st.min_fiyat || "0"} - ${st.max_fiyat || "∞"} TL`, { min_fiyat: "", max_fiyat: "" });
    if (st.min_yil || st.max_yil) ekle(`Yıl: ${st.min_yil || "-"} - ${st.max_yil || "-"}`, { min_yil: "", max_yil: "" });
    if (st.min_km || st.max_km) ekle(`KM: ${st.min_km || "0"} - ${st.max_km || "∞"}`, { min_km: "", max_km: "" });
    if (st.yakit) ekle(`Yakıt: ${st.yakit}`, { yakit: "" });
    if (st.vites) ekle(`Vites: ${st.vites}`, { vites: "" });
    if (st.kasa) ekle(`Kasa: ${st.kasa}`, { kasa: "" });
    if (st.hasar === "hatasiz") ekle("Hatasız / Boyasız", { hasar: "" });
    if (st.hasar === "kazali") ekle("Hasarlı / Boyalı", { hasar: "" });
    if (st.min_m2 || st.max_m2) ekle(`m²: ${st.min_m2 || "0"} - ${st.max_m2 || "∞"}`, { min_m2: "", max_m2: "" });
    if (st.kredi) ekle("Krediye Uygun", { kredi: false });
    if (st.takas) ekle("Takas", { takas: false });

    if (chips.length === 0) {
        chipsEl.innerHTML = "";
        chipsEl.style.display = "none";
        return;
    }
    chipsEl.style.display = "flex";
    chipsEl.innerHTML = chips.map((c) => `
        <span class="filter-chip">${esc(c.label)}
            <button type="button" data-patch='${esc(JSON.stringify(c.patch))}' aria-label="Kaldır">×</button>
        </span>
    `).join("") + `<button type="button" class="filter-chip-clear" id="chipClearAll">Tümünü Temizle</button>`;

    chipsEl.querySelectorAll("button[data-patch]").forEach((b) => {
        b.addEventListener("click", function () { kategoriSecimUygula(JSON.parse(this.dataset.patch)); });
    });
    const clr = document.getElementById("chipClearAll");
    if (clr) clr.addEventListener("click", tumFiltreleriTemizle);
}

/* =====================================================================
   VİTRİN (ÖNE ÇIKAN İLANLAR)
   ===================================================================== */
const KISA_AYLAR = ["", "Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

function kisaTarih(iso) {
    if (!iso) return "";
    const p = String(iso).slice(0, 10).split("-");
    if (p.length !== 3) return "";
    const ay = Number(p[1]);
    return `${Number(p[2])} ${KISA_AYLAR[ay] || ""}`;
}

function vitrinKartHtml(ilan) {
    if (!ilan) return "";
    const kat = kategoriBilgi(ilan.kategori);
    const normKat = kategoriNormalize(ilan.kategori);
    const url = `/ilan/${encodeURIComponent(ilan.id)}`;
    const kapak = ilanKapak(ilan);
    const fotoSayi = (ilan.resimler_liste || []).length;

    let ustEtiket = `${kat.ikon} ${kat.ad}`;
    let altEtiket = "";
    const pills = [];

    if (ARAC_KATEGORILER.has(normKat)) {
        ustEtiket = ilanDeger(ilan, "marka") || kat.ad;
        altEtiket = [aracSeriGoster(ilan), aracAltModelGoster(ilan), ilanDeger(ilan, "paket")].filter(Boolean).join(" ");
        if (ilanDeger(ilan, "yil")) pills.push(String(ilanDeger(ilan, "yil")));
        if (ilanDeger(ilan, "km") !== "") pills.push(`${sayiFormatla(ilanDeger(ilan, "km"))} km`);
        if (ilanDeger(ilan, "yakit")) pills.push(ilanDeger(ilan, "yakit"));
        if (ilanDeger(ilan, "vites")) pills.push(ilanDeger(ilan, "vites"));
    } else if (MAKINE_KATEGORILER.has(normKat)) {
        ustEtiket = ilanDeger(ilan, "marka") || kat.ad;
        altEtiket = [ilanDeger(ilan, "alt_kategori"), ilanDeger(ilan, "model")].filter(Boolean).join(" • ");
        if (ilanDeger(ilan, "yil")) pills.push(String(ilanDeger(ilan, "yil")));
        if (ilanDeger(ilan, "calisma_saati") !== "") pills.push(`${sayiFormatla(ilanDeger(ilan, "calisma_saati"))} saat`);
        if (ilanDeger(ilan, "motor_gucu")) pills.push(ilanDeger(ilan, "motor_gucu"));
    } else if (normKat === "Daire" || normKat === "Ev") {
        altEtiket = ilanDeger(ilan, "ilan_durumu") || "";
        if (ilanDeger(ilan, "metrekare") !== "") pills.push(`${sayiFormatla(ilanDeger(ilan, "metrekare"))} m²`);
        if (ilanDeger(ilan, "oda_sayisi")) pills.push(ilanDeger(ilan, "oda_sayisi"));
        if (ilanDeger(ilan, "isitma")) pills.push(ilanDeger(ilan, "isitma"));
    } else if (normKat === "Dukkan") {
        altEtiket = [ilanDeger(ilan, "isyeri_tipi"), ilanDeger(ilan, "isyeri_ilan_durumu")].filter(Boolean).join(" • ");
        if (ilanDeger(ilan, "isyeri_metrekare") !== "") pills.push(`${sayiFormatla(ilanDeger(ilan, "isyeri_metrekare"))} m²`);
    } else {
        altEtiket = ilanDeger(ilan, "imar_durumu") || ilanDeger(ilan, "arsa_ilan_durumu") || "";
        if (ilanDeger(ilan, "arsa_metrekare") !== "") pills.push(`${sayiFormatla(ilanDeger(ilan, "arsa_metrekare"))} m²`);
        if (ilanDeger(ilan, "ada_no")) pills.push(`Ada ${ilanDeger(ilan, "ada_no")}`);
    }

    const konum = [ilan.sehir || "Adana", ilan.ilce || "Kozan"].filter(Boolean).join(" / ");
    const fiyatStr = sayiFormatla(ilan.fiyat);

    return `
        <a href="${url}" class="v-card">
            <div class="v-card-img">
                <img src="${esc(kapak)}" alt="${esc(ilan.baslik)}" loading="lazy" onerror="this.onerror=null;this.src='${VARSAYILAN_RESIM}';">
                ${fotoSayi > 0 ? `<span class="v-card-photo-cnt">📷 ${fotoSayi}</span>` : ""}
            </div>
            <div class="v-card-body">
                <div class="v-card-brand">${esc(ustEtiket)}</div>
                <div class="v-card-title">${esc(ilan.baslik || "İlan")}</div>
                ${altEtiket ? `<div class="v-card-sub">${esc(altEtiket)}</div>` : ""}
                <div class="v-card-pills">${pills.slice(0, 4).map((p) => `<span class="v-pill">${esc(p)}</span>`).join("")}</div>
                <div style="margin-top:2px;">${rozetHtml(ilan)}</div>
                <div class="v-card-price-box">${esc(fiyatStr)}<span>TL</span></div>
                <div class="v-card-foot">
                    <span>📍 ${esc(konum)}</span>
                    <span>${esc(kisaTarih(ilan.olusturma_tarihi))}</span>
                </div>
            </div>
        </a>
    `;
}

function vitriniCiz() {
    const panel = document.getElementById("showcasePanel");
    const grid = document.getElementById("showcaseGrid");
    if (!panel || !grid) return;

    const kaynak = filtrelenmisUrunler.slice(0, 20);
    if (kaynak.length === 0) {
        panel.style.display = "none";
        return;
    }
    panel.style.display = "block";
    grid.innerHTML = kaynak.map(vitrinKartHtml).join("");
}

function miniIlanHtml(ilan, gosterGoruntulenme = false) {
    const url = `/ilan/${encodeURIComponent(ilan.id)}`;
    const konum = [ilan.sehir || "Adana", ilan.ilce || "Kozan"].filter(Boolean).join(" / ");
    const gSayi = Number(ilan.goruntulenme || 0);
    return `
        <a href="${url}" class="mini-listing-item">
            <img src="${esc(ilanKapak(ilan))}" alt="${esc(ilan.baslik)}" loading="lazy" onerror="this.onerror=null;this.src='${VARSAYILAN_RESIM}';">
            <div class="mini-info">
                <div class="mini-title">${esc(ilan.baslik || "İlan")}</div>
                <div class="mini-price">${esc(fiyatFormatla(ilan.fiyat))}</div>
                <div class="mini-meta">${esc(konum)}${gosterGoruntulenme ? ` • 👁 ${gSayi}` : ""}</div>
            </div>
        </a>
    `;
}

function yanListeleriCiz() {
    const yeniEl = document.getElementById("yeniIlanlarList");
    const popEl = document.getElementById("enCokGoruntulenenList");
    const yeniSayac = document.getElementById("yeniSayac");
    const popSayac = document.getElementById("populerSayac");

    if (yeniEl) {
        const yeniler = [...urunler].sort((a, b) => Number(b.id || 0) - Number(a.id || 0)).slice(0, 10);
        if (yeniSayac) yeniSayac.textContent = String(urunler.length);
        yeniEl.innerHTML = yeniler.length
            ? yeniler.map((i) => miniIlanHtml(i, false)).join("")
            : `<div class="mini-empty">Henüz ilan yok.</div>`;
    }

    if (popEl) {
        const populerler = [...urunler]
            .sort((a, b) => (Number(b.goruntulenme || 0) - Number(a.goruntulenme || 0)) || (Number(b.id || 0) - Number(a.id || 0)))
            .slice(0, 20);
        if (popSayac) popSayac.textContent = `Top ${Math.min(20, populerler.length)}`;
        popEl.innerHTML = populerler.length
            ? populerler.map((i) => miniIlanHtml(i, true)).join("")
            : `<div class="mini-empty">Henüz ilan yok.</div>`;
    }
}

/* =====================================================================
   SONUÇLARI LİSTELE (TABLO & KART GÖRÜNÜMÜ)
   ===================================================================== */
function sonuclariCiz() {
    const wrap = document.getElementById("ilanSonucAlani");
    const sayacEl = document.getElementById("sonucSayaci");
    if (!wrap) return;

    const liste = filtrelenmisUrunler;
    if (sayacEl) {
        sayacEl.innerHTML = `Toplam <strong>${liste.length}</strong> ilan bulundu`;
    }

    if (liste.length === 0) {
        wrap.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔎</div>
                <h3>Seçtiğiniz kriterlere uygun ilan bulunamadı</h3>
                <p>Üst kategorilerden birine dönebilir, filtreleri esnetebilir veya hemen yeni ilan ekleyebilirsiniz.</p>
                <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                    <button type="button" class="btn btn-outline" id="emptyResetBtn">Filtreleri Temizle</button>
                    <a href="/urun_ekle_sayfa" class="btn btn-primary">+ İlan Ver</a>
                </div>
            </div>
        `;
        const b = document.getElementById("emptyResetBtn");
        if (b) b.addEventListener("click", tumFiltreleriTemizle);
        return;
    }

    if (filtreState.gorunum === "kart") {
        wrap.innerHTML = `<div class="listing-grid">${liste.map((ilan) => {
            const kat = kategoriBilgi(ilan.kategori);
            const url = `/ilan/${encodeURIComponent(ilan.id)}`;
            const pCnt = (ilan.resimler_liste || []).length;
            return `
                <div class="listing-card">
                    <a href="${url}" class="lc-img-wrap">
                        <img src="${esc(ilanKapak(ilan))}" alt="${esc(ilan.baslik)}" loading="lazy" onerror="this.onerror=null;this.src='${VARSAYILAN_RESIM}';">
                        <span class="lc-cat-badge" style="background:${kat.renk};">${kat.ikon} ${esc(kat.ad)}</span>
                        ${pCnt > 0 ? `<span class="lc-photo-cnt">📷 ${pCnt}</span>` : ""}
                    </a>
                    <div class="lc-body">
                        <a href="${url}" class="lc-title">${esc(ilan.baslik || "İlan")}</a>
                        <div class="lc-meta">${esc(teknikOzet(ilan) || kat.ad)}</div>
                        <div>${rozetHtml(ilan)} <span class="lt-code">${esc(ilan.ilan_kodu || "--")}</span></div>
                        <div class="lc-foot">
                            <span class="price-text">${esc(fiyatFormatla(ilan.fiyat))}</span>
                            ${whatsappButonuHtml(ilan, true)}
                        </div>
                    </div>
                </div>
            `;
        }).join("")}</div>`;
        return;
    }

    // Sahibinden.com stili tablo görünümü
    const otoModu = ARAC_KATEGORILER.has(filtreState.kategori);
    wrap.innerHTML = `
        <div class="listing-table-wrap">
            <table class="listing-table">
                <thead>
                    <tr>
                        <th style="width:118px;">Fotoğraf</th>
                        <th>${otoModu ? "Marka / Seri / Model / Paket" : "Kategori / Tip"}</th>
                        <th>İlan Başlığı</th>
                        <th>${otoModu ? "Yıl / KM" : "Özellik"}</th>
                        <th>${otoModu ? "Yakıt / Vites" : "Durum"}</th>
                        <th style="text-align:right;">Fiyat</th>
                        <th style="text-align:center;">İletişim</th>
                    </tr>
                </thead>
                <tbody>
                    ${liste.map((ilan) => {
                        const kat = kategoriBilgi(ilan.kategori);
                        const normKat = kategoriNormalize(ilan.kategori);
                        const url = `/ilan/${encodeURIComponent(ilan.id)}`;
                        let modelHtml = `<strong>${kat.ikon} ${esc(kat.ad)}</strong>`;
                        let ozellikHtml = "-";
                        let durumHtml = "-";

                        if (ARAC_KATEGORILER.has(normKat)) {
                            const marka = ilanDeger(ilan, "marka");
                            const seri = aracSeriGoster(ilan);
                            const alt = aracAltModelGoster(ilan);
                            const paket = ilanDeger(ilan, "paket");
                            modelHtml = `<strong>${esc([marka, seri].filter(Boolean).join(" ") || kat.ad)}</strong>${esc([alt, paket].filter(Boolean).join(" • ") || "-")}`;
                            ozellikHtml = `<strong>${esc(ilanDeger(ilan, "yil") || "-")}</strong><br><span style="color:#7c8798;font-size:11.5px;">${ilanDeger(ilan, "km") !== "" ? esc(sayiFormatla(ilanDeger(ilan, "km")) + " km") : "-"}</span>`;
                            durumHtml = `${esc(ilanDeger(ilan, "yakit") || "-")}<br><span style="color:#7c8798;font-size:11.5px;">${esc(ilanDeger(ilan, "vites") || "-")}</span>`;
                        } else if (MAKINE_KATEGORILER.has(normKat)) {
                            modelHtml = `<strong>${kat.ikon} ${esc(ilanDeger(ilan, "marka") || kat.ad)}</strong>${esc(ilanDeger(ilan, "alt_kategori") || ilanDeger(ilan, "model") || "-")}`;
                            ozellikHtml = `<strong>${esc(ilanDeger(ilan, "yil") || "-")}</strong><br><span style="color:#7c8798;font-size:11.5px;">${ilanDeger(ilan, "calisma_saati") !== "" ? esc(sayiFormatla(ilanDeger(ilan, "calisma_saati")) + " saat") : "-"}</span>`;
                            durumHtml = `${esc(ilanDeger(ilan, "motor_gucu") || "-")}<br><span style="color:#7c8798;font-size:11.5px;">${esc(ilanDeger(ilan, "cekis") || "-")}</span>`;
                        } else if (normKat === "Daire" || normKat === "Ev") {
                            modelHtml = `<strong>${kat.ikon} ${esc(ilanDeger(ilan, "emlak_tipi") || kat.ad)}</strong>${esc(ilanDeger(ilan, "ilan_durumu") || "-")}`;
                            ozellikHtml = `${ilanDeger(ilan, "metrekare") !== "" ? esc(sayiFormatla(ilanDeger(ilan, "metrekare")) + " m²") : "-"}<br><span style="color:#7c8798;font-size:11.5px;">${esc(ilanDeger(ilan, "oda_sayisi") || "-")}</span>`;
                            durumHtml = `${esc(ilanDeger(ilan, "bulundugu_kat") || "-")}<br><span style="color:#7c8798;font-size:11.5px;">${esc(ilanDeger(ilan, "isitma") || "-")}</span>`;
                        } else if (normKat === "Dukkan") {
                            modelHtml = `<strong>${kat.ikon} ${esc(ilanDeger(ilan, "isyeri_tipi") || kat.ad)}</strong>${esc(ilanDeger(ilan, "isyeri_ilan_durumu") || ilanDeger(ilan, "ilan_durumu") || "-")}`;
                            ozellikHtml = `${ilanDeger(ilan, "isyeri_metrekare") !== "" ? esc(sayiFormatla(ilanDeger(ilan, "isyeri_metrekare")) + " m²") : "-"}`;
                            durumHtml = `${esc(ilanDeger(ilan, "isyeri_kat") || "-")}`;
                        } else {
                            modelHtml = `<strong>${kat.ikon} ${esc(kat.ad)}</strong>${esc(ilanDeger(ilan, "imar_durumu") || ilanDeger(ilan, "arsa_ilan_durumu") || "-")}`;
                            ozellikHtml = `${ilanDeger(ilan, "arsa_metrekare") !== "" ? esc(sayiFormatla(ilanDeger(ilan, "arsa_metrekare")) + " m²") : "-"}`;
                            durumHtml = `Ada ${esc(ilanDeger(ilan, "ada_no") || "-")} / ${esc(ilanDeger(ilan, "parsel_no") || "-")}`;
                        }

                        return `
                            <tr onclick="window.location.href='${url}'">
                                <td><img src="${esc(ilanKapak(ilan))}" class="lt-thumb" alt="${esc(ilan.baslik)}" loading="lazy" onerror="this.onerror=null;this.src='${VARSAYILAN_RESIM}';"></td>
                                <td class="lt-model-cell">${modelHtml}</td>
                                <td>
                                    <a href="${url}" class="lt-title" onclick="event.stopPropagation();">${esc(ilan.baslik || "İlan")}</a>
                                    <div class="lt-sub">
                                        <span class="lt-code">${esc(ilan.ilan_kodu || "--")}</span>
                                        ${rozetHtml(ilan)}
                                    </div>
                                </td>
                                <td>${ozellikHtml}</td>
                                <td>${durumHtml}</td>
                                <td class="lt-price">${esc(fiyatFormatla(ilan.fiyat))}</td>
                                <td style="text-align:center;">${whatsappButonuHtml(ilan, true)}</td>
                            </tr>
                        `;
                    }).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function senkronizeFiltreInputlari() {
    const map = {
        headerSearchInput: "q",
        daKategori: "kategori",
        daMarka: "marka",
        daSeri: "seri",
        daModel: "model",
        fMinFiyat: "min_fiyat",
        fMaxFiyat: "max_fiyat",
        fMinYil: "min_yil",
        fMaxYil: "max_yil",
        fMinKm: "min_km",
        fMaxKm: "max_km",
        fYakit: "yakit",
        fVites: "vites",
        fKasa: "kasa",
        fHasar: "hasar",
        fDurum: "durum",
        fMinM2: "min_m2",
        fMaxM2: "max_m2",
        fSehir: "sehir",
        fIlce: "ilce",
        fKimden: "kimden",
        fCekis: "cekis",
        fRenk: "renk",
        fMinSaat: "min_saat",
        fMaxSaat: "max_saat",
        fMinHp: "min_hp",
        fMakineModel: "makine_model",
        fLastik: "lastik",
        fOda: "oda",
        fIsitma: "isitma",
        fMinBinaYasi: "min_bina_yasi",
        fMaxBinaYasi: "max_bina_yasi",
        fBulunduguKat: "bulundugu_kat",
        fToplamKat: "toplam_kat",
        fEsyali: "esyali",
        fIsyeriTipi: "isyeri_tipi",
        fImar: "imar",
        fAdaNo: "ada_no",
        fParselNo: "parsel_no",
        fTapu: "tapu",
        pazarSira: "sira",
    };
    Object.entries(map).forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (el) el.value = filtreState[key] || (key === "sira" ? "varsayilan" : "");
    });
    const markaEl = document.getElementById("daMarka");
    const seriEl = document.getElementById("daSeri");
    const modelEl = document.getElementById("daModel");
    const kategori = kategoriNormalize(filtreState.kategori);
    if (!kategori || (!ARAC_KATEGORILER.has(kategori) && !MAKINE_KATEGORILER.has(kategori))) {
        [markaEl, seriEl, modelEl].forEach((el) => {
            if (!el) return;
            el.style.display = "none";
            el.disabled = true;
        });
    } else {
        if (markaEl) { markaEl.style.display = ""; markaEl.disabled = false; }
        if (seriEl) { seriEl.style.display = ""; seriEl.disabled = false; }
        if (modelEl) {
            modelEl.style.display = ARAC_KATEGORILER.has(kategori) ? "" : "none";
            modelEl.disabled = !ARAC_KATEGORILER.has(kategori);
        }
    }
    const kredi = document.getElementById("fKredi");
    const takas = document.getElementById("fTakas");
    if (kredi) kredi.checked = !!filtreState.kredi;
    if (takas) takas.checked = !!filtreState.takas;
    document.querySelectorAll(".qp-pill").forEach((pill) => {
        pill.classList.toggle("active", pill.dataset.pmin === filtreState.min_fiyat && pill.dataset.pmax === filtreState.max_fiyat);
    });
    detayFiltreAlanlariniGuncelle();

    const btnListe = document.getElementById("viewBtnListe");
    const btnKart = document.getElementById("viewBtnKart");
    if (btnListe) btnListe.classList.toggle("active", filtreState.gorunum === "liste");
    if (btnKart) btnKart.classList.toggle("active", filtreState.gorunum === "kart");
}

function tumFiltreleriTemizle() {
    Object.keys(filtreState).forEach((key) => {
        if (key === "gorunum" || key === "sadeceDolu") return;
        filtreState[key] = typeof filtreState[key] === "boolean" ? false : "";
    });
    filtreState.sira = "varsayilan";
    filtreState.agacAra = "";
    senkronizeFiltreInputlari();
    tumunuUygula();
}

function tumunuUygula() {
    const sonuc = urunler.filter((i) => ilanFiltreUyumu(i, filtreState));

    if (filtreState.sira === "fiyatArtan") sonuc.sort((a, b) => Number(a.fiyat || 0) - Number(b.fiyat || 0));
    else if (filtreState.sira === "fiyatAzalan") sonuc.sort((a, b) => Number(b.fiyat || 0) - Number(a.fiyat || 0));
    else if (filtreState.sira === "yilYeni") sonuc.sort((a, b) => Number(ilanDeger(b, "yil") || 0) - Number(ilanDeger(a, "yil") || 0));
    else if (filtreState.sira === "kmDusuk") sonuc.sort((a, b) => Number(ilanDeger(a, "km") || ilanDeger(a, "metrekare") || 0) - Number(ilanDeger(b, "km") || ilanDeger(b, "metrekare") || 0));
    else if (filtreState.sira === "populer") sonuc.sort((a, b) => Number(b.goruntulenme || 0) - Number(a.goruntulenme || 0));
    else if (filtreState.sira === "yeni") sonuc.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

    filtrelenmisUrunler = sonuc;
    vitrinIndex = 0;

    // Marka / kategori ikon şeridindeki aktif durumu güncelle
    document.querySelectorAll(".brand-chip[data-brand], .strip-more-item[data-brand]").forEach((b) => {
        b.classList.toggle("active", trLower(b.dataset.brand) === trLower(filtreState.marka));
    });
    document.querySelectorAll(".cat-icon-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.cat === filtreState.kategori);
    });

    urlStateYaz();
    kategoriAgaciniCiz();
    breadcrumbCiz();
    yanListeleriCiz();
    vitriniCiz();
    sonuclariCiz();
}

async function anaSayfaBaslat() {
    const wrap = document.getElementById("ilanSonucAlani");
    if (!wrap) return;

    urlStateOku();
    senkronizeFiltreInputlari();

    try {
        const [ilanRes] = await Promise.all([
            fetch("/api/ilanlar", { cache: "no-store" }),
            katalogYukle(),
        ]);
        if (!ilanRes.ok) throw new Error("HTTP " + ilanRes.status);
        const data = await ilanRes.json();
        urunler = (Array.isArray(data) ? data : []).filter(Boolean).map((i) => {
            i.kategori = kategoriNormalize(i.kategori);
            return i;
        });
        konumSecenekleriniDoldur();
        senkronizeFiltreInputlari();
        tumunuUygula();
    } catch (err) {
        wrap.innerHTML = `<div class="alert alert-danger">İlanlar yüklenirken hata oluştu: ${esc(err.message)}</div>`;
    }

    // Header arama formu ana sayfada canlı filtrelesin
    const hForm = document.getElementById("headerSearchForm");
    const hInput = document.getElementById("headerSearchInput");
    if (hForm && hInput) {
        hForm.addEventListener("submit", function (e) {
            e.preventDefault();
            filtreState.q = hInput.value.trim();
            tumunuUygula();
        });
        hInput.addEventListener("input", function () {
            filtreState.q = hInput.value.trim();
            tumunuUygula();
        });
    }

    // Sol filtre formu
    const fForm = document.getElementById("sidebarFilterForm");
    if (fForm) {
        detayAkordiyonAnimasyonlariniKur();
        fForm.addEventListener("submit", function (e) {
            e.preventDefault();
            const formFields = {
                daKategori: "kategori", daMarka: "marka", daSeri: "seri", daModel: "model",
                fMinFiyat: "min_fiyat", fMaxFiyat: "max_fiyat", fMinYil: "min_yil", fMaxYil: "max_yil",
                fMinKm: "min_km", fMaxKm: "max_km", fYakit: "yakit", fVites: "vites", fKasa: "kasa",
                fHasar: "hasar", fMinM2: "min_m2", fMaxM2: "max_m2", fSehir: "sehir", fIlce: "ilce",
                fKimden: "kimden", fCekis: "cekis", fRenk: "renk", fMinSaat: "min_saat", fMaxSaat: "max_saat",
                fMinHp: "min_hp", fMakineModel: "makine_model", fLastik: "lastik", fOda: "oda",
                fIsitma: "isitma", fMinBinaYasi: "min_bina_yasi", fMaxBinaYasi: "max_bina_yasi",
                fBulunduguKat: "bulundugu_kat", fToplamKat: "toplam_kat", fEsyali: "esyali",
                fIsyeriTipi: "isyeri_tipi", fImar: "imar", fAdaNo: "ada_no", fParselNo: "parsel_no", fTapu: "tapu",
            };
            Object.entries(formFields).forEach(([id, key]) => {
                const el = document.getElementById(id);
                if (el) filtreState[key] = el.value.trim();
            });
            filtreState.durum = document.getElementById("fDurum")?.value || "";
            filtreState.kredi = !!document.getElementById("fKredi")?.checked;
            filtreState.takas = !!document.getElementById("fTakas")?.checked;
            senkronizeFiltreInputlari();
            tumunuUygula();
        });
    }

    document.getElementById("fResetBtn")?.addEventListener("click", tumFiltreleriTemizle);
    document.getElementById("agacSifirlaBtn")?.addEventListener("click", tumFiltreleriTemizle);

    const doluToggle = document.getElementById("sadeceDoluToggle");
    if (doluToggle) {
        doluToggle.addEventListener("change", function () {
            filtreState.sadeceDolu = this.checked;
            kategoriAgaciniCiz();
        });
    }

    const siraEl = document.getElementById("pazarSira");
    if (siraEl) {
        siraEl.addEventListener("change", function () {
            filtreState.sira = this.value;
            tumunuUygula();
        });
    }

    document.getElementById("viewBtnListe")?.addEventListener("click", function () {
        filtreState.gorunum = "liste";
        senkronizeFiltreInputlari();
        urlStateYaz();
        sonuclariCiz();
    });
    document.getElementById("viewBtnKart")?.addEventListener("click", function () {
        filtreState.gorunum = "kart";
        senkronizeFiltreInputlari();
        urlStateYaz();
        sonuclariCiz();
    });

    // Vitrin butonları
    document.getElementById("onceki")?.addEventListener("click", function () {
        if (!filtrelenmisUrunler.length) return;
        vitrinIndex = (vitrinIndex - 1 + filtrelenmisUrunler.length) % filtrelenmisUrunler.length;
        vitriniCiz();
    });
    document.getElementById("sonraki")?.addEventListener("click", function () {
        if (!filtrelenmisUrunler.length) return;
        vitrinIndex = (vitrinIndex + 1) % filtrelenmisUrunler.length;
        vitriniCiz();
    });
    document.getElementById("rastgele")?.addEventListener("click", function () {
        if (filtrelenmisUrunler.length <= 1) return;
        let idx;
        do { idx = Math.floor(Math.random() * filtrelenmisUrunler.length); } while (idx === vitrinIndex);
        vitrinIndex = idx;
        vitriniCiz();
    });

    // Mobil filtre paneli aç/kapat
    document.getElementById("mobileFilterToggle")?.addEventListener("click", function () {
        const sb = document.getElementById("marketSidebar");
        if (sb) {
            sb.classList.toggle("open");
            this.textContent = sb.classList.contains("open") ? "✕ Filtreleri Gizle" : "⚙ Kategoriler ve Detaylı Arama";
        }
    });

    // Marka hızlı erişim şeridi + "Diğerleri" açılır menüsü
    document.querySelectorAll(".brand-chip[data-brand], .strip-more-item[data-brand]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const menu = document.getElementById("brandMoreMenu");
            const moreBtn = document.getElementById("brandMoreBtn");
            if (menu) menu.style.display = "none";
            if (moreBtn) moreBtn.setAttribute("aria-expanded", "false");
            kategoriSecimUygula({ kategori: "Otomobil", marka: btn.dataset.brand, seri: "", model: "", paket: "", durum: "", alt: "" });
        });
    });

    const moreBtn = document.getElementById("brandMoreBtn");
    const moreMenu = document.getElementById("brandMoreMenu");
    if (moreBtn && moreMenu) {
        moreBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const open = moreMenu.style.display === "none" || !moreMenu.style.display;
            moreMenu.style.display = open ? "grid" : "none";
            moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
        });
        document.addEventListener("click", (e) => {
            if (!e.target.closest(".strip-more-wrap")) {
                moreMenu.style.display = "none";
                moreBtn.setAttribute("aria-expanded", "false");
            }
        });
    }

    // Kategori ikon şeridi
    document.querySelectorAll(".cat-icon-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            kategoriSecimUygula({ kategori: btn.dataset.cat, marka: "", seri: "", model: "", paket: "", durum: "", alt: "" });
        });
    });

    // Hızlı fiyat pill butonları (500 bin altı, 500 bin - 1 milyon vb.)
    document.querySelectorAll(".qp-pill").forEach((pill) => {
        pill.addEventListener("click", () => {
            const pmin = pill.dataset.pmin || "";
            const pmax = pill.dataset.pmax || "";
            const minEl = document.getElementById("fMinFiyat");
            const maxEl = document.getElementById("fMaxFiyat");
            if (minEl) minEl.value = pmin;
            if (maxEl) maxEl.value = pmax;
            document.querySelectorAll(".qp-pill").forEach((x) => x.classList.remove("active"));
            pill.classList.add("active");
            filtreState.min_fiyat = pmin;
            filtreState.max_fiyat = pmax;
            tumunuUygula();
        });
    });

    // Yeni Eklenenler -> Tümünü Listele
    document.getElementById("yeniTumuBtn")?.addEventListener("click", () => {
        filtreState.sira = "yeni";
        senkronizeFiltreInputlari();
        tumunuUygula();
        document.getElementById("tumIlanlarBolumu")?.scrollIntoView({ behavior: "smooth" });
    });

    // Sol Detaylı Arama Marka/Model kaskad seçimleri
    detayliAramaMarkaKur();
}

async function detayliAramaMarkaKur() {
    const katEl = document.getElementById("daKategori");
    const markaEl = document.getElementById("daMarka");
    const seriEl = document.getElementById("daSeri");
    const modelEl = document.getElementById("daModel");
    if (!katEl || !markaEl || !seriEl || !modelEl) return;

    const kat = await katalogYukle();
    const mk = await makineKatalogYukle();

    function yenile() {
        const k = katEl.value;
        if (ARAC_KATEGORILER.has(k)) {
            markaEl.disabled = false;
            markaEl.style.display = "";
            seriEl.style.display = "";
            modelEl.style.display = "";
            markaEl.innerHTML = `<option value="">Marka (Tümü)</option>` + Object.keys(kat).sort((a, b) => a.localeCompare(b, "tr")).map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
            if (filtreState.marka && kat[filtreState.marka]) markaEl.value = filtreState.marka;
            const m = markaEl.value;
            if (m && kat[m]) {
                seriEl.disabled = false;
                seriEl.innerHTML = `<option value="">Seri (Tümü)</option>` + Object.keys(kat[m]).sort().map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
                if (filtreState.seri && kat[m][filtreState.seri]) seriEl.value = filtreState.seri;
                const s = seriEl.value;
                if (s && kat[m][s]) {
                    modelEl.disabled = false;
                    modelEl.innerHTML = `<option value="">Model / Motor</option>` + Object.keys(kat[m][s]).sort().map((mo) => `<option value="${esc(mo)}">${esc(mo)}</option>`).join("");
                    if (filtreState.model) modelEl.value = filtreState.model;
                } else { modelEl.disabled = true; modelEl.innerHTML = `<option value="">Model / Motor</option>`; }
            } else {
                seriEl.disabled = true; seriEl.innerHTML = `<option value="">Seri</option>`;
                modelEl.disabled = true; modelEl.innerHTML = `<option value="">Model / Motor</option>`;
            }
        } else if (MAKINE_KATEGORILER.has(k)) {
            markaEl.disabled = false;
            markaEl.style.display = "";
            seriEl.style.display = "";
            modelEl.style.display = "none";
            const machineBrands = mk.markalar[k] || [];
            markaEl.innerHTML = `<option value="">Marka (Tümü)</option>` + machineBrands.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
            if (machineBrands.includes(filtreState.marka)) markaEl.value = filtreState.marka;
            seriEl.disabled = false;
            const machineTypes = mk.alt_kategoriler[k] || [];
            seriEl.innerHTML = `<option value="">Alt Tip (Tümü)</option>` + machineTypes.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join("");
            if (machineTypes.includes(filtreState.seri)) seriEl.value = filtreState.seri;
            modelEl.disabled = true; modelEl.innerHTML = `<option value="">-</option>`;
        } else {
            markaEl.disabled = true; markaEl.innerHTML = `<option value="">Önce araç türü seçin</option>`;
            seriEl.disabled = true; seriEl.innerHTML = `<option value="">Seri / Alt tip</option>`;
            modelEl.disabled = true; modelEl.innerHTML = `<option value="">Model / Motor</option>`;
            markaEl.style.display = "none";
            seriEl.style.display = "none";
            modelEl.style.display = "none";
        }
        detayFiltreAlanlariniGuncelle();
    }

    detayliAramaSecenekleriniYenile = yenile;
    katEl.addEventListener("change", () => {
        kategoriSecimUygula({ kategori: katEl.value, marka: "", seri: "", model: "", paket: "", durum: "", alt: "" });
    });
    markaEl.addEventListener("change", () => {
        kategoriSecimUygula({ marka: markaEl.value, seri: "", model: "", paket: "" });
    });
    seriEl.addEventListener("change", () => {
        kategoriSecimUygula({ seri: seriEl.value, model: "", paket: "" });
    });
    modelEl.addEventListener("change", () => {
        kategoriSecimUygula({ model: modelEl.value, paket: "" });
    });

    katEl.value = filtreState.kategori || "";
    yenile();
}

/* =====================================================================
   İLAN EKLE / GÜNCELLE FORMU: 4 KADEMELİ ARAÇ SEÇİMİ
   Marka -> Seri (Auris) -> Model/Motor (1.4 D-4D) -> Paket (Advance)
   ===================================================================== */
function manuelAlanToggle(selectEl, wrapId) {
    const wrap = document.getElementById(wrapId);
    if (!wrap || !selectEl) return;
    wrap.classList.toggle("show", selectEl.value === "__diger__");
}

function selectDoldur(selectEl, items, placeholder, selectedVal, manuelWrapId, manuelInputId) {
    if (!selectEl) return;
    selectEl.innerHTML = "";
    const optBos = document.createElement("option");
    optBos.value = "";
    optBos.textContent = placeholder;
    selectEl.appendChild(optBos);

    let bulundu = false;
    items.forEach((it) => {
        const val = typeof it === "string" ? it : it.value;
        const txt = typeof it === "string" ? it : it.label;
        const o = document.createElement("option");
        o.value = val;
        o.textContent = txt;
        if (selectedVal && trLower(val) === trLower(selectedVal)) {
            o.selected = true;
            bulundu = true;
        }
        selectEl.appendChild(o);
    });

    const optDiger = document.createElement("option");
    optDiger.value = "__diger__";
    optDiger.textContent = "Diğer (Kendim yazacağım)";
    selectEl.appendChild(optDiger);

    if (selectedVal && !bulundu) {
        selectEl.value = "__diger__";
        const mi = document.getElementById(manuelInputId);
        if (mi) mi.value = selectedVal;
    }
    manuelAlanToggle(selectEl, manuelWrapId);
}

async function aracKaskadBaslat(mevcut = {}) {
    const markaEl = document.getElementById("marka");
    const seriEl = document.getElementById("seri");
    const modelEl = document.getElementById("model");
    const paketEl = document.getElementById("paket");
    if (!markaEl || !seriEl || !modelEl || !paketEl) return;

    const kat = await katalogYukle();
    const markalar = Object.keys(kat).sort((a, b) => a.localeCompare(b, "tr"));

    // Legacy ilan desteği: seri boşsa model'i seri olarak kontrol et
    let initMarka = mevcut.marka || "";
    let initSeri = mevcut.seri || "";
    let initModel = mevcut.model || "";
    let initPaket = mevcut.paket || "";
    if (!initSeri && initModel && kat[initMarka] && kat[initMarka][initModel]) {
        initSeri = initModel;
        initModel = "";
    }

    const yakitEl = document.getElementById("yakit_oto");
    const vitesEl = document.getElementById("vites_oto");
    const kasaEl = document.getElementById("kasa_oto");

    function paketleriYenile(seciliPaket = "") {
        const m = markaEl.value;
        const s = seriEl.value;
        const mo = modelEl.value;
        if (!mo || mo === "__diger__" || !kat[m] || !kat[m][s] || !kat[m][s][mo]) {
            paketEl.disabled = !mo;
            selectDoldur(paketEl, [], mo ? "Paket (opsiyonel)" : "Önce model seçin", seciliPaket, "paketDigerWrap", "paket_diger");
            return;
        }
        const motorBilgi = kat[m][s][mo];
        const benzersiz = [];
        (motorBilgi.paketler || []).forEach((p) => {
            if (!benzersiz.some((x) => x.value === p.ad)) {
                benzersiz.push({ value: p.ad, label: p.ad, vites: p.vites });
            }
        });
        paketEl.disabled = false;
        selectDoldur(paketEl, benzersiz, "Paket Seçiniz", seciliPaket, "paketDigerWrap", "paket_diger");

        // Otomatik yakıt / kasa önerisi (boşsa doldur)
        if (yakitEl && !yakitEl.value && motorBilgi.yakit) yakitEl.value = motorBilgi.yakit;
        if (kasaEl && !kasaEl.value && motorBilgi.kasa) kasaEl.value = motorBilgi.kasa;
    }

    function modelleriYenile(seciliModel = "", seciliPaket = "") {
        const m = markaEl.value;
        const s = seriEl.value;
        if (!s || s === "__diger__" || !kat[m] || !kat[m][s]) {
            modelEl.disabled = !s;
            selectDoldur(modelEl, [], s ? "Model / motor" : "Önce seri seçin", seciliModel, "modelDigerWrap", "model_diger");
            paketleriYenile(seciliPaket);
            return;
        }
        const modeller = Object.keys(kat[m][s]).sort((a, b) => a.localeCompare(b, "tr"));
        modelEl.disabled = false;
        selectDoldur(modelEl, modeller, "Model / Motor", seciliModel, "modelDigerWrap", "model_diger");
        paketleriYenile(seciliPaket);
    }

    function serileriYenile(seciliSeri = "", seciliModel = "", seciliPaket = "") {
        const m = markaEl.value;
        if (!m || m === "__diger__" || !kat[m]) {
            seriEl.disabled = !m;
            selectDoldur(seriEl, [], m ? "Seri yazınız" : "Önce marka seçin", seciliSeri, "seriDigerWrap", "seri_diger");
            modelleriYenile(seciliModel, seciliPaket);
            return;
        }
        const seriler = Object.keys(kat[m]).sort((a, b) => a.localeCompare(b, "tr"));
        seriEl.disabled = false;
        selectDoldur(seriEl, seriler, "Seri Seçiniz", seciliSeri, "seriDigerWrap", "seri_diger");
        modelleriYenile(seciliModel, seciliPaket);
    }

    selectDoldur(markaEl, markalar, "Marka Seçiniz", initMarka, "markaDigerWrap", "marka_diger");
    serileriYenile(initSeri, initModel, initPaket);

    markaEl.addEventListener("change", () => {
        manuelAlanToggle(markaEl, "markaDigerWrap");
        serileriYenile("", "", "");
    });
    seriEl.addEventListener("change", () => {
        manuelAlanToggle(seriEl, "seriDigerWrap");
        modelleriYenile("", "");
    });
    modelEl.addEventListener("change", () => {
        manuelAlanToggle(modelEl, "modelDigerWrap");
        paketleriYenile("");
    });
    paketEl.addEventListener("change", () => {
        manuelAlanToggle(paketEl, "paketDigerWrap");
        const m = markaEl.value, s = seriEl.value, mo = modelEl.value, pk = paketEl.value;
        if (vitesEl && !vitesEl.value && kat[m]?.[s]?.[mo]?.paketler) {
            const bulunan = kat[m][s][mo].paketler.find((p) => p.ad === pk && p.vites);
            if (bulunan) vitesEl.value = bulunan.vites;
        }
    });
}

const KATEGORI_ORNEKLERI = {
    Otomobil: {
        baslik: "Örn: Hatasız Toyota Auris 1.4 D-4D Advance",
        fiyat: "Örn: 850000",
        aciklama: "Aracınız hakkında detaylı bilgi yazınız (bakım geçmişi, ekspertiz, değişen/boya, tramer, donanım, takas durumu)...",
        ipucu: "Araç başlığında marka, seri, motor/model ve paket bilgisini belirtin.",
        emlakBaslik: "",
        binaTipleri: [],
    },
    Daire: {
        baslik: "Örn: Sahibinden Temiz 3+1 Doğalgazlı Daire",
        fiyat: "Örn: 2750000",
        aciklama: "Daire hakkında detaylı bilgi yazınız (cephe, oda düzeni, site özellikleri, ulaşım, okul/market yakınlığı, kredi durumu)...",
        ipucu: "Daire başlığında konum, satılık/kiralık durumu ve oda sayısını (örn: 3+1) belirtin.",
        emlakBaslik: "🏢 Daire Bilgileri",
        binaTipleri: ["Apartman Dairesi", "Rezidans", "Dubleks", "Çatı Dubleks"],
    },
    Ev: {
        baslik: "Örn: Sahibinden Bahçeli Tek Katlı Müstakil Ev",
        fiyat: "Örn: 3500000",
        aciklama: "Müstakil ev hakkında detaylı bilgi yazınız (arsa payı, bahçe/avlu, kat sayısı, ısınma, tadilat durumu ve konum)...",
        ipucu: "Ev başlığında müstakil/villa tipi, bahçe/avlu ve oda sayısını belirtin.",
        emlakBaslik: "🏡 Müstakil Ev / Villa Bilgileri",
        binaTipleri: ["Müstakil Ev", "Villa", "Köy Evi", "Çiftlik Evi", "Yazlık"],
    },
    Dukkan: {
        baslik: "Örn: Sahibinden Cadde Cepheli 130 m² Dükkan",
        fiyat: "Örn: 4500000",
        aciklama: "İş yeri hakkında detaylı bilgi yazınız (cephe, tavan yüksekliği, depo/ofis bölümü, kiracı durumu, araç park imkanı)...",
        ipucu: "İş yeri başlığında konum, metrekare ve iş yeri tipini belirtin.",
        emlakBaslik: "",
        binaTipleri: [],
    },
    Arsa: {
        baslik: "Örn: Sahibinden İmarlı Köşe Parsel Arsa",
        fiyat: "Örn: 2000000",
        aciklama: "Arsa hakkında detaylı bilgi yazınız (imar durumu, ada/parsel bilgisi, cephe, yol/altyapı ve kat karşılığı bilgisi)...",
        ipucu: "Arsa başlığında imar durumu, metrekare veya köşe/yatırımlık özelliğini belirtin.",
        emlakBaslik: "",
        binaTipleri: [],
    },
    Pickup: {
        baslik: "Örn: Sahibinden 4x4 Toyota Hilux Adventure",
        fiyat: "Örn: 1250000",
        aciklama: "Pickup / arazi aracının 4x4 durumu, kasa aksesuarları, bakım geçmişi ve ekspertiz bilgisini yazınız...",
        ipucu: "Pickup başlığında marka, model, 4x4/4x2 ve donanım bilgisini belirtin.",
        emlakBaslik: "",
        binaTipleri: [],
    },
    Ticari: {
        baslik: "Örn: Sahibinden Temiz Renault Kangoo 1.5 dCi",
        fiyat: "Örn: 485000",
        aciklama: "Ticari aracın kullanım amacı, bakım geçmişi, koltuk/cam durumu, ekspertiz ve takas bilgisini yazınız...",
        ipucu: "Ticari araç başlığında marka, seri, motor ve paket bilgisini belirtin.",
        emlakBaslik: "",
        binaTipleri: [],
    },
    Traktor: {
        baslik: "Örn: Sahibinden 4x4 Kabinli New Holland Traktör",
        fiyat: "Örn: 1450000",
        aciklama: "Traktörün çalışma saati, kabin/klima durumu, lastik durumu, bakım geçmişi ve ekipman bilgilerini yazınız...",
        ipucu: "Traktör başlığında marka, model, beygir gücü veya 4x4 özelliğini belirtin.",
        emlakBaslik: "",
        binaTipleri: [],
    },
    IsMakinesi: {
        baslik: "Örn: Çalışır Durumda JCB 3CX Kazıcı Yükleyici Kepçe",
        fiyat: "Örn: 2800000",
        aciklama: "İş makinesinin çalışma saati, hidrolik/motor durumu, kova/ataşman bilgileri ve bakım geçmişini yazınız...",
        ipucu: "İş makinesi başlığında makine tipini (kepçe, forklift, beko loder), marka ve modeli yazın.",
        emlakBaslik: "",
        binaTipleri: [],
    },
    Tarla: {
        baslik: "Örn: Sahibinden Yol Kenarı Satılık Tarla",
        fiyat: "Örn: 1500000",
        aciklama: "Tarla hakkında detaylı bilgi yazınız (toprak yapısı, sulama imkanı, elektrik/yol durumu, ağaç/ekili ürün bilgisi, konum)...",
        ipucu: "Tarla başlığında konum, dönüm/m², yol veya sulama imkanını belirtin.",
        emlakBaslik: "",
        binaTipleri: [],
    },
};

function formKategoriPanelleriniAyarla() {
    const katEl = document.getElementById("kategori_secim");
    if (!katEl) return;
    const kat = kategoriNormalize(katEl.value);

    const paneller = {
        "alan-otomobil": ARAC_KATEGORILER.has(kat),
        "alan-makine": MAKINE_KATEGORILER.has(kat),
        "alan-emlak": kat === "Daire" || kat === "Ev",
        "alan-dukkan": kat === "Dukkan",
        "alan-arsa": kat === "Arsa" || kat === "Tarla",
    };

    Object.entries(paneller).forEach(([id, acik]) => {
        const el = document.getElementById(id);
        if (el) el.style.display = acik ? "block" : "none";
    });

    // Makine (Traktör / İş Makinesi) alt kategori ve markaları doldur
    if (MAKINE_KATEGORILER.has(kat)) {
        makineSecenekleriDoldur(kat);
    }

    // Kategoriye göre başlık, fiyat, açıklama placeholder ve yardımcı yazıları güncelle
    const ornek = KATEGORI_ORNEKLERI[kat] || KATEGORI_ORNEKLERI.Otomobil;
    const baslikInput = document.getElementById("ilan_baslik");
    const fiyatInput = document.getElementById("ilan_fiyat");
    const aciklamaInput = document.getElementById("ilan_aciklama");
    const baslikIpucu = document.getElementById("ilanBaslikIpucu");
    if (baslikInput) baslikInput.placeholder = ornek.baslik;
    if (fiyatInput) fiyatInput.placeholder = ornek.fiyat;
    if (aciklamaInput) aciklamaInput.placeholder = ornek.aciklama;
    if (baslikIpucu) baslikIpucu.textContent = ornek.ipucu;

    // Daire vs Müstakil Ev mantıksal alan ayrımı
    if (kat === "Daire" || kat === "Ev") {
        const emlakBaslik = document.getElementById("emlakBolumBaslik");
        if (emlakBaslik && ornek.emlakBaslik) emlakBaslik.textContent = ornek.emlakBaslik;

        const binaSelect = document.getElementById("bina_tipi_select");
        if (binaSelect && ornek.binaTipleri.length) {
            const mevcut = binaSelect.value;
            binaSelect.innerHTML = `<option value="">Seçiniz</option>` +
                ornek.binaTipleri.map((t) => `<option value="${esc(t)}"${t === mevcut ? " selected" : ""}>${esc(t)}</option>`).join("");
        }

        document.querySelectorAll(".daire-only").forEach((el) => {
            el.style.display = kat === "Daire" ? "" : "none";
            if (kat === "Ev") {
                el.querySelectorAll('input[type="checkbox"]').forEach((cb) => { cb.checked = false; });
            }
        });
    }

    // Arsa vs Tarla mantıksal alan ayrımı (Arsa ve Tarla'da Doğalgaz yoktur)
    if (kat === "Arsa" || kat === "Tarla") {
        document.querySelectorAll(".arsa-only").forEach((el) => {
            el.style.display = kat === "Arsa" ? "" : "none";
            if (kat === "Tarla") {
                el.querySelectorAll('input[type="checkbox"]').forEach((cb) => { cb.checked = false; });
            }
        });
        const baslik = document.getElementById("arsaBolumBaslik");
        if (baslik) baslik.textContent = kat === "Tarla" ? "🌾 Tarla Bilgileri" : "🌍 Arsa Bilgileri";
    }
}

function fotoOnizlemeKur(inputId, gridId, maxSayi = MAX_FOTO) {
    const input = document.getElementById(inputId);
    const grid = document.getElementById(gridId);
    const info = document.getElementById("fotoSecimDurumu");
    if (!input || !grid) return;

    input.addEventListener("change", function () {
        let files = Array.from(input.files || []);
        if (files.length > maxSayi) {
            files = files.slice(0, maxSayi);
            try {
                const dt = new DataTransfer();
                files.forEach((f) => dt.items.add(f));
                input.files = dt.files;
            } catch (_) {}
        }
        grid.innerHTML = "";
        if (info) {
            if (files.length > 0) {
                info.style.display = "block";
                info.textContent = `✓ ${files.length} / ${maxSayi} fotoğraf yüklemeye hazır.`;
            } else {
                info.style.display = "none";
            }
        }
        files.forEach((file, idx) => {
            const card = document.createElement("div");
            card.className = "upload-preview-card";
            card.innerHTML = `<span class="upload-preview-badge">${idx + 1}</span><img alt="${esc(file.name)}"><div class="fname">${esc(file.name)}</div>`;
            grid.appendChild(card);
            const reader = new FileReader();
            reader.onload = (e) => { card.querySelector("img").src = e.target.result; };
            reader.readAsDataURL(file);
        });
    });
}

let makineKatalogu = null;

async function makineKatalogYukle() {
    if (makineKatalogu) return makineKatalogu;
    try {
        const res = await fetch("/api/makine/katalog", { cache: "force-cache" });
        if (res.ok) makineKatalogu = await res.json();
    } catch (_) {}
    makineKatalogu = makineKatalogu || { alt_kategoriler: {}, markalar: {} };
    return makineKatalogu;
}

async function makineSecenekleriDoldur(kat) {
    const altEl = document.getElementById("makine_alt_kategori");
    const markaEl = document.getElementById("makine_marka");
    if (!altEl || !markaEl) return;
    const mk = await makineKatalogYukle();
    const mevcutAlt = (window.MEVCUT_MAKINE && window.MEVCUT_MAKINE.alt_kategori) || altEl.value || "";
    const mevcutMarka = (window.MEVCUT_MAKINE && window.MEVCUT_MAKINE.marka) || markaEl.value || "";

    const altlar = mk.alt_kategoriler[kat] || [];
    altEl.innerHTML = `<option value="">Alt Tip Seçiniz</option>` + altlar.map((a) => `<option value="${esc(a)}"${a === mevcutAlt ? " selected" : ""}>${esc(a)}</option>`).join("");

    const markalar = mk.markalar[kat] || [];
    markaEl.innerHTML = `<option value="">Marka Seçiniz</option>` + markalar.map((m) => `<option value="${esc(m)}"${m === mevcutMarka ? " selected" : ""}>${esc(m)}</option>`).join("");
    markaEl.onchange = () => manuelAlanToggle(markaEl, "makineMarkaDigerWrap");
    const baslik = document.getElementById("makineBolumBaslik");
    if (baslik) baslik.textContent = kat === "Traktor" ? "🚜 Traktör Bilgileri" : "🚧 İş Makinesi / Kepçe Bilgileri";
}

/* =====================================================================
   HIZLI ARAMA ÇUBUĞU (ANA SAYFA) + CANLI ARAMA ÖNERİLERİ (HEADER)
   ===================================================================== */
async function hizliAramaKur() {
    const form = document.getElementById("quickSearchForm");
    if (!form) return;
    const katEl = document.getElementById("qsKategori");
    const markaEl = document.getElementById("qsMarka");
    const seriEl = document.getElementById("qsSeri");
    const minYilEl = document.getElementById("qsMinYil");
    const maxYilEl = document.getElementById("qsMaxYil");
    const minFiyatEl = document.getElementById("qsMinFiyat");
    const maxFiyatEl = document.getElementById("qsMaxFiyat");
    const tabs = document.querySelectorAll(".hero-qs-tab");

    const kat = await katalogYukle();
    const mk = await makineKatalogYukle();

    // Yıl seçeneklerini doldur (2026 -> 1990)
    const yilOpts = (label) => {
        let s = `<option value="">${label}</option>`;
        for (let y = 2026; y >= 1990; y--) s += `<option value="${y}">${y}</option>`;
        return s;
    };
    const m2Opts = (label) => {
        const vals = [50, 75, 100, 120, 150, 200, 300, 500, 1000, 2500, 5000, 10000, 25000];
        return `<option value="">${label}</option>` + vals.map((v) => `<option value="${v}">${v.toLocaleString("tr-TR")} m²</option>`).join("");
    };
    const fiyatOpts = (label) => {
        const vals = [50000, 100000, 250000, 400000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000, 7500000, 10000000];
        return `<option value="">${label}</option>` + vals.map((v) => `<option value="${v}">${v.toLocaleString("tr-TR")} TL</option>`).join("");
    };

    if (minFiyatEl) minFiyatEl.innerHTML = fiyatOpts("Fiyat min");
    if (maxFiyatEl) maxFiyatEl.innerHTML = fiyatOpts("Fiyat maks");

    let aktifGrup = "arac";
    const GRUP_KATEGORILER = {
        arac: [
            { v: "", l: "Araç türü (Tümü)" },
            { v: "Otomobil", l: "Otomobil" },
            { v: "Pickup", l: "Pickup / Arazi" },
            { v: "Ticari", l: "Ticari / Van" },
        ],
        makine: [
            { v: "", l: "Makine türü (Tümü)" },
            { v: "Traktor", l: "Traktör / Tarım" },
            { v: "IsMakinesi", l: "İş Makinesi / Kepçe" },
        ],
        emlak: [
            { v: "", l: "Emlak türü (Tümü)" },
            { v: "Daire", l: "Daire" },
            { v: "Ev", l: "Müstakil Ev" },
            { v: "Dukkan", l: "Dükkan / İş Yeri" },
            { v: "Arsa", l: "Arsa" },
            { v: "Tarla", l: "Tarla" },
        ],
    };

    function katListesiniYenile(grup, secili = "") {
        aktifGrup = grup;
        tabs.forEach((t) => t.classList.toggle("active", t.dataset.qsGroup === grup));
        const liste = GRUP_KATEGORILER[grup] || GRUP_KATEGORILER.arac;
        katEl.innerHTML = liste.map((x) => `<option value="${x.v}">${x.l}</option>`).join("");
        if (secili && liste.some((x) => x.v === secili)) katEl.value = secili;

        if (grup === "emlak") {
            if (minYilEl) minYilEl.innerHTML = m2Opts("m² min");
            if (maxYilEl) maxYilEl.innerHTML = m2Opts("m² maks");
        } else {
            if (minYilEl) minYilEl.innerHTML = yilOpts("Yıl min");
            if (maxYilEl) maxYilEl.innerHTML = yilOpts("Yıl maks");
        }
        alanlariYenile();
    }

    function alanlariYenile() {
        const k = katEl.value;
        if (aktifGrup === "emlak" || (k && !ARAC_KATEGORILER.has(k) && !MAKINE_KATEGORILER.has(k))) {
            markaEl.disabled = !k;
            markaEl.innerHTML = `<option value="">Durum (Tümü)</option><option value="Satılık">Satılık</option><option value="Kiralık">Kiralık</option>`;
            if (filtreState.durum) markaEl.value = filtreState.durum;
            const altlar = emlakAltSecenekleri(k);
            if (k && altlar.length) {
                seriEl.disabled = false;
                const etiket = k === "Arsa" ? "İmar (Tümü)" : (k === "Dukkan" ? "Tip (Tümü)" : "Oda (Tümü)");
                seriEl.innerHTML = `<option value="">${etiket}</option>` + altlar.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join("");
                if (filtreState.alt) seriEl.value = filtreState.alt;
            } else {
                seriEl.disabled = true;
                seriEl.innerHTML = `<option value="">Alt Tip</option>`;
            }
            return;
        }

        if (ARAC_KATEGORILER.has(k)) {
            markaEl.disabled = false;
            const markalar = Object.keys(kat).sort((a, b) => a.localeCompare(b, "tr"));
            const prevMarka = markaEl.value || filtreState.marka || "";
            markaEl.innerHTML = `<option value="">Marka (Tümü)</option>` + markalar.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
            if (prevMarka && kat[prevMarka]) markaEl.value = prevMarka;
            const m = markaEl.value;
            if (m && kat[m]) {
                seriEl.disabled = false;
                const seriler = Object.keys(kat[m]).sort((a, b) => a.localeCompare(b, "tr"));
                const prevSeri = seriEl.value || filtreState.seri || "";
                seriEl.innerHTML = `<option value="">Model (Tümü)</option>` + seriler.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
                if (prevSeri && kat[m][prevSeri]) seriEl.value = prevSeri;
            } else {
                seriEl.disabled = true;
                seriEl.innerHTML = `<option value="">Model (Tümü)</option>`;
            }
        } else if (MAKINE_KATEGORILER.has(k)) {
            markaEl.disabled = false;
            markaEl.innerHTML = `<option value="">Marka (Tümü)</option>` + (mk.markalar[k] || []).map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
            seriEl.disabled = false;
            seriEl.innerHTML = `<option value="">Alt Tip (Tümü)</option>` + (mk.alt_kategoriler[k] || []).map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join("");
        } else {
            markaEl.disabled = true;
            markaEl.innerHTML = `<option value="">Marka (önce tür seçin)</option>`;
            seriEl.disabled = true;
            seriEl.innerHTML = `<option value="">Model (Tümü)</option>`;
        }
    }

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            markaEl.value = "";
            seriEl.value = "";
            filtreState.marka = "";
            filtreState.seri = "";
            filtreState.durum = "";
            filtreState.alt = "";
            katListesiniYenile(tab.dataset.qsGroup, "");
        });
    });

    katEl.addEventListener("change", () => {
        markaEl.value = "";
        seriEl.value = "";
        filtreState.marka = "";
        filtreState.seri = "";
        filtreState.durum = "";
        filtreState.alt = "";
        alanlariYenile();
    });

    markaEl.addEventListener("change", () => {
        if (aktifGrup !== "emlak") {
            seriEl.value = "";
            filtreState.marka = markaEl.value;
            filtreState.seri = "";
            alanlariYenile();
        }
    });

    form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (aktifGrup === "emlak") {
            kategoriSecimUygula({
                kategori: katEl.value,
                marka: "",
                seri: "",
                model: "",
                paket: "",
                durum: markaEl.disabled ? "" : markaEl.value,
                alt: seriEl.disabled ? "" : seriEl.value,
                min_m2: minYilEl?.value || "",
                max_m2: maxYilEl?.value || "",
                min_yil: "",
                max_yil: "",
                min_fiyat: minFiyatEl?.value || "",
                max_fiyat: maxFiyatEl?.value || "",
            });
        } else {
            kategoriSecimUygula({
                kategori: katEl.value,
                marka: markaEl.disabled ? "" : markaEl.value,
                seri: seriEl.disabled ? "" : seriEl.value,
                model: "",
                paket: "",
                durum: "",
                alt: "",
                min_yil: minYilEl?.value || "",
                max_yil: maxYilEl?.value || "",
                min_m2: "",
                max_m2: "",
                min_fiyat: minFiyatEl?.value || "",
                max_fiyat: maxFiyatEl?.value || "",
            });
        }
    });

    // URL'deki mevcut kategoriye göre başlangıç sekmesini seç
    let baslangicGrup = "arac";
    if (MAKINE_KATEGORILER.has(filtreState.kategori)) baslangicGrup = "makine";
    else if (filtreState.kategori && !ARAC_KATEGORILER.has(filtreState.kategori)) baslangicGrup = "emlak";

    katListesiniYenile(baslangicGrup, filtreState.kategori);
    if (filtreState.min_fiyat && minFiyatEl) minFiyatEl.value = filtreState.min_fiyat;
    if (filtreState.max_fiyat && maxFiyatEl) maxFiyatEl.value = filtreState.max_fiyat;
    if (baslangicGrup === "emlak") {
        if (filtreState.min_m2 && minYilEl) minYilEl.value = filtreState.min_m2;
        if (filtreState.max_m2 && maxYilEl) maxYilEl.value = filtreState.max_m2;
    } else {
        if (filtreState.min_yil && minYilEl) minYilEl.value = filtreState.min_yil;
        if (filtreState.max_yil && maxYilEl) maxYilEl.value = filtreState.max_yil;
    }
}

function canliOneriKur() {
    const input = document.getElementById("headerSearchInput");
    const box = document.getElementById("searchSuggestBox");
    if (!input || !box) return;

    const kategoriListesi = Object.entries(KATEGORI_META).map(([k, v]) => ({ k, ...v }));

    async function gosterOneriler() {
        const q = trLower(input.value);
        if (q.length < 2) { box.style.display = "none"; return; }

        const kat = await katalogYukle();
        const katEslesme = kategoriListesi.filter((c) => trLower(c.ad).includes(q) || trLower(c.k).includes(q)).slice(0, 4);

        const aracEslesme = [];
        for (const [m, seriler] of Object.entries(kat)) {
            if (aracEslesme.length >= 6) break;
            if (trLower(m).includes(q)) {
                aracEslesme.push({ label: m, url: `/?kategori=Otomobil&marka=${encodeURIComponent(m)}`, meta: "Marka" });
            }
            for (const [s, modeller] of Object.entries(seriler)) {
                if (aracEslesme.length >= 6) break;
                const ms = `${m} ${s}`;
                if (trLower(s).includes(q) || trLower(ms).includes(q)) {
                    aracEslesme.push({ label: `${m} › ${s}`, url: `/?kategori=Otomobil&marka=${encodeURIComponent(m)}&seri=${encodeURIComponent(s)}`, meta: "Seri" });
                }
                for (const [mo, info] of Object.entries(modeller)) {
                    if (aracEslesme.length >= 6) break;
                    const full = `${m} ${s} ${mo}`;
                    if (trLower(full).includes(q) || (info.paketler || []).some((p) => trLower(`${full} ${p.ad}`).includes(q))) {
                        aracEslesme.push({ label: `${m} › ${s} › ${mo}`, url: `/?kategori=Otomobil&marka=${encodeURIComponent(m)}&seri=${encodeURIComponent(s)}&model=${encodeURIComponent(mo)}`, meta: "Model" });
                    }
                }
            }
        }

        const ilanEslesme = (urunler || []).filter((i) => aramaMetni(i).includes(q)).slice(0, 4);

        if (!katEslesme.length && !aracEslesme.length && !ilanEslesme.length) {
            box.style.display = "none";
            return;
        }

        let html = "";
        if (katEslesme.length) {
            html += `<div class="suggest-group-title">Kategoriler</div>` +
                katEslesme.map((c) => `<a href="/?kategori=${encodeURIComponent(c.k)}" class="suggest-item"><span>${c.ikon} ${esc(c.ad)}</span><span class="suggest-meta">Kategori</span></a>`).join("");
        }
        if (aracEslesme.length) {
            html += `<div class="suggest-group-title">Araç Hiyerarşisi</div>` +
                aracEslesme.map((a) => `<a href="${a.url}" class="suggest-item"><span>🚗 ${esc(a.label)}</span><span class="suggest-meta">${esc(a.meta)}</span></a>`).join("");
        }
        if (ilanEslesme.length) {
            html += `<div class="suggest-group-title">Eşleşen İlanlar</div>` +
                ilanEslesme.map((i) => `<a href="/ilan/${i.id}" class="suggest-item"><span>${esc(i.baslik)}</span><span class="suggest-meta">${esc(fiyatFormatla(i.fiyat))}</span></a>`).join("");
        }
        box.innerHTML = html;
        box.style.display = "block";
    }

    input.addEventListener("input", gosterOneriler);
    input.addEventListener("focus", gosterOneriler);
    document.addEventListener("click", (e) => {
        if (!e.target.closest(".header-search-wrap")) box.style.display = "none";
    });
}

/* =====================================================================
   DOM HAZIR
   ===================================================================== */
document.addEventListener("DOMContentLoaded", function () {
    // Tüm sayfalarda header canlı arama önerileri
    canliOneriKur();

    // Ana sayfa
    if (document.getElementById("ilanSonucAlani")) {
        anaSayfaBaslat().then(() => hizliAramaKur());
    }

    // İlan ekle / güncelle formu
    const katEl = document.getElementById("kategori_secim");
    if (katEl) {
        katEl.addEventListener("change", formKategoriPanelleriniAyarla);
        formKategoriPanelleriniAyarla();
        aracKaskadBaslat(window.MEVCUT_ARAC || {});
        if (typeof ekspertizKur === "function" && document.getElementById("formEkspertiz")) {
            ekspertizKur("formEkspertiz", "ekspertiz_json", window.MEVCUT_EKSPERTIZ || "{}", true);
        }
        const inp = document.getElementById("resimler");
        const maxKalan = inp && inp.dataset.kalan ? Number(inp.dataset.kalan) : MAX_FOTO;
        fotoOnizlemeKur("resimler", "onizleme", maxKalan);
    }
});

window.lightboxAc = lightboxAc;
window.lightboxKapat = lightboxKapat;
window.lightboxGez = lightboxGez;
window.detayResimDegistir = detayResimDegistir;
window.kategoriSecimUygula = kategoriSecimUygula;
window.tumFiltreleriTemizle = tumFiltreleriTemizle;
