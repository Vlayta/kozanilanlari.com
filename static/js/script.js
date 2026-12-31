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

/* Lightbox durumu */
let lbList = [];
let lbIndex = 0;

/* Kategori meta */
const KATEGORI_META = {
    Otomobil: { ad: "Otomobil", ikon: "🚗", renk: "#2d6cdf", grup: "Vasıta" },
    Daire:    { ad: "Daire", ikon: "🏢", renk: "#16a34a", grup: "Emlak" },
    Ev:       { ad: "Müstakil Ev", ikon: "🏡", renk: "#0d9488", grup: "Emlak" },
    Dukkan:   { ad: "Dükkan / İş Yeri", ikon: "🏪", renk: "#d97706", grup: "Emlak" },
    Arsa:     { ad: "Arsa", ikon: "🌍", renk: "#7c3aed", grup: "Emlak" },
    Tarla:    { ad: "Tarla", ikon: "🌾", renk: "#15803d", grup: "Emlak" },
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
    if (kategoriNormalize(ilan.kategori) !== "Otomobil") return false;
    return (
        Number(ilanDeger(ilan, "degisen") || 0) === 1 ||
        Number(ilanDeger(ilan, "boya") || 0) === 1 ||
        Number(ilanDeger(ilan, "tramer") || 0) === 1
    );
}

function rozetHtml(ilan) {
    const kat = kategoriNormalize(ilan.kategori);
    if (kat === "Otomobil") {
        return ilanHasarliMi(ilan)
            ? `<span class="badge badge-warning">Hasarlı / Boyalı</span>`
            : `<span class="badge badge-success">Hatasız</span>`;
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
    if (kat === "Otomobil") {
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
    filtreState.kredi = sp.get("kredi") === "1";
    filtreState.takas = sp.get("takas") === "1";
    filtreState.sira = sp.get("sira") || "varsayilan";
    filtreState.gorunum = sp.get("gorunum") === "kart" ? "kart" : "liste";
}

function urlStateYaz() {
    const sp = new URLSearchParams();
    ["kategori", "marka", "seri", "model", "paket", "durum", "alt", "q",
     "min_fiyat", "max_fiyat", "min_yil", "max_yil", "min_km", "max_km",
     "yakit", "vites", "kasa", "hasar", "min_m2", "max_m2"].forEach((k) => {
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

function ilanFiltreUyumu(ilan, state) {
    const kat = kategoriNormalize(ilan.kategori);
    if (state.kategori && kat !== state.kategori) return false;

    if (kat === "Otomobil") {
        if (!aracEslesiyorMu(ilan, state)) return false;
    } else if (state.marka || state.seri || state.model || state.paket) {
        return false;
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

    if (kat === "Otomobil") {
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
    } else if (state.kategori === "Otomobil") {
        return false;
    }

    if (kat !== "Otomobil") {
        const m2 = Number(ilanDeger(ilan, "metrekare") || ilanDeger(ilan, "isyeri_metrekare") || ilanDeger(ilan, "arsa_metrekare") || 0);
        if (state.min_m2 !== "" && m2 < Number(state.min_m2)) return false;
        if (state.max_m2 !== "" && m2 > Number(state.max_m2)) return false;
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
    tumunuUygula();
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
        const otoSayi = sayimBul((i) => kategoriNormalize(i.kategori) === "Otomobil");
        html += `<button type="button" class="cat-tree-item ${otoSayi ? "has-items" : "zero"}" data-patch='{"kategori":"Otomobil","marka":"","seri":"","model":"","paket":"","durum":"","alt":""}'>
            <span class="cat-tree-item-label">Otomobil</span>
            <span class="cat-tree-count">(${otoSayi})</span>
        </button>`;

        // Popüler markalar önizleme
        ["Toyota", "Fiat", "Renault", "Volkswagen", "Honda", "Hyundai", "Ford"].forEach((m) => {
            const c = sayimBul((i) => kategoriNormalize(i.kategori) === "Otomobil" && trLower(ilanDeger(i, "marka")) === trLower(m));
            html += `<button type="button" class="cat-tree-item ${c ? "has-items" : "zero"}" style="padding-left:24px;font-size:12.5px;" data-patch='${esc(JSON.stringify({ kategori: "Otomobil", marka: m, seri: "", model: "", paket: "", durum: "", alt: "" }))}'>
                <span class="cat-tree-item-label">${esc(m)}</span>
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
    // Otomobil hiyerarşisi
    else if (st.kategori === "Otomobil") {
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
    if (otoGrup) otoGrup.style.display = st.kategori === "Otomobil" ? "flex" : "none";
    if (emlakGrup) emlakGrup.style.display = st.kategori && st.kategori !== "Otomobil" ? "flex" : "none";
}

/* Breadcrumb ve aktif filtre etiketleri */
function breadcrumbCiz() {
    const el = document.getElementById("marketBreadcrumb");
    if (!el) return;
    const st = filtreState;
    const parcalar = [{ label: "Ana Sayfa", patch: { kategori: "", marka: "", seri: "", model: "", paket: "", durum: "", alt: "", q: "" } }];

    if (st.kategori) {
        const b = kategoriBilgi(st.kategori);
        parcalar.push({ label: b.grup, patch: null });
        parcalar.push({ label: b.ad, patch: { marka: "", seri: "", model: "", paket: "", durum: "", alt: "" } });
    }
    if (st.kategori === "Otomobil") {
        if (st.marka) parcalar.push({ label: st.marka, patch: { seri: "", model: "", paket: "" } });
        if (st.seri) parcalar.push({ label: st.seri, patch: { model: "", paket: "" } });
        if (st.model) parcalar.push({ label: st.model, patch: { paket: "" } });
        if (st.paket) parcalar.push({ label: st.paket, patch: {} });
    } else if (st.kategori) {
        if (st.durum) parcalar.push({ label: st.durum, patch: { alt: "" } });
        if (st.alt) parcalar.push({ label: st.alt, patch: {} });
    }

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
function vitrinKartHtml(ilan) {
    if (!ilan) return "";
    const kat = kategoriBilgi(ilan.kategori);
    const urls = ilanResimUrlleri(ilan);
    const url = `/ilan/${encodeURIComponent(ilan.id)}`;
    const thumbs = urls.length > 1
        ? `<div class="showcase-thumbs">${urls.slice(0, 6).map((u) => `<img src="${esc(u)}" alt="" onerror="this.style.display='none'" onclick="event.preventDefault();this.closest('.showcase-card').querySelector('.showcase-img-wrap img').src=this.src;">`).join("")}</div>`
        : "";
    return `
        <div class="showcase-card">
            <a href="${url}" class="showcase-img-wrap">
                <img src="${esc(urls[0])}" alt="${esc(ilan.baslik)}" onerror="this.onerror=null;this.src='${VARSAYILAN_RESIM}';">
                <span class="showcase-code-badge">${esc(ilan.ilan_kodu || "--")}</span>
                <span class="showcase-cat-badge" style="background:${kat.renk};">${kat.ikon} ${esc(kat.ad)}</span>
            </a>
            ${thumbs}
            <div class="showcase-body">
                <a href="${url}" class="title-link"><h4>${esc(ilan.baslik || "İlan")}</h4></a>
                <div class="showcase-specs">${esc(teknikOzet(ilan) || "Detaylar için tıklayın")}</div>
                <div>${rozetHtml(ilan)}</div>
                <div class="showcase-foot">
                    <span class="price-text">${esc(fiyatFormatla(ilan.fiyat))}</span>
                    ${whatsappButonuHtml(ilan, true)}
                </div>
            </div>
        </div>
    `;
}

function vitriniCiz() {
    const panel = document.getElementById("showcasePanel");
    const grid = document.getElementById("showcaseGrid");
    if (!panel || !grid) return;

    const kaynak = filtrelenmisUrunler.length > 0 ? filtrelenmisUrunler : [];
    if (kaynak.length === 0) {
        panel.style.display = "none";
        return;
    }
    panel.style.display = "block";
    if (vitrinIndex >= kaynak.length) vitrinIndex = 0;

    const kartlar = [kaynak[vitrinIndex]];
    if (kaynak.length > 1) kartlar.push(kaynak[(vitrinIndex + 1) % kaynak.length]);
    grid.innerHTML = kartlar.map(vitrinKartHtml).join("");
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
    const otoModu = filtreState.kategori === "Otomobil";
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

                        if (normKat === "Otomobil") {
                            const marka = ilanDeger(ilan, "marka");
                            const seri = aracSeriGoster(ilan);
                            const alt = aracAltModelGoster(ilan);
                            const paket = ilanDeger(ilan, "paket");
                            modelHtml = `<strong>${esc([marka, seri].filter(Boolean).join(" ") || "Otomobil")}</strong>${esc([alt, paket].filter(Boolean).join(" • ") || "-")}`;
                            ozellikHtml = `<strong>${esc(ilanDeger(ilan, "yil") || "-")}</strong><br><span style="color:#7c8798;font-size:11.5px;">${ilanDeger(ilan, "km") !== "" ? esc(sayiFormatla(ilanDeger(ilan, "km")) + " km") : "-"}</span>`;
                            durumHtml = `${esc(ilanDeger(ilan, "yakit") || "-")}<br><span style="color:#7c8798;font-size:11.5px;">${esc(ilanDeger(ilan, "vites") || "-")}</span>`;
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
        fMinM2: "min_m2",
        fMaxM2: "max_m2",
        pazarSira: "sira",
    };
    Object.entries(map).forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (el) el.value = filtreState[key] || (key === "sira" ? "varsayilan" : "");
    });
    const kredi = document.getElementById("fKredi");
    const takas = document.getElementById("fTakas");
    if (kredi) kredi.checked = !!filtreState.kredi;
    if (takas) takas.checked = !!filtreState.takas;

    const btnListe = document.getElementById("viewBtnListe");
    const btnKart = document.getElementById("viewBtnKart");
    if (btnListe) btnListe.classList.toggle("active", filtreState.gorunum === "liste");
    if (btnKart) btnKart.classList.toggle("active", filtreState.gorunum === "kart");
}

function tumFiltreleriTemizle() {
    Object.assign(filtreState, {
        kategori: "", marka: "", seri: "", model: "", paket: "", durum: "", alt: "",
        q: "", min_fiyat: "", max_fiyat: "", min_yil: "", max_yil: "", min_km: "", max_km: "",
        yakit: "", vites: "", kasa: "", hasar: "", min_m2: "", max_m2: "",
        kredi: false, takas: false, sira: "varsayilan", agacAra: "",
    });
    senkronizeFiltreInputlari();
    tumunuUygula();
}

function tumunuUygula() {
    const sonuc = urunler.filter((i) => ilanFiltreUyumu(i, filtreState));

    if (filtreState.sira === "fiyatArtan") sonuc.sort((a, b) => Number(a.fiyat || 0) - Number(b.fiyat || 0));
    else if (filtreState.sira === "fiyatAzalan") sonuc.sort((a, b) => Number(b.fiyat || 0) - Number(a.fiyat || 0));
    else if (filtreState.sira === "yilYeni") sonuc.sort((a, b) => Number(ilanDeger(b, "yil") || 0) - Number(ilanDeger(a, "yil") || 0));
    else if (filtreState.sira === "kmDusuk") sonuc.sort((a, b) => Number(ilanDeger(a, "km") || ilanDeger(a, "metrekare") || 0) - Number(ilanDeger(b, "km") || ilanDeger(b, "metrekare") || 0));
    else if (filtreState.sira === "yeni") sonuc.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

    filtrelenmisUrunler = sonuc;
    vitrinIndex = 0;

    urlStateYaz();
    kategoriAgaciniCiz();
    breadcrumbCiz();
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
        fForm.addEventListener("submit", function (e) {
            e.preventDefault();
            filtreState.min_fiyat = document.getElementById("fMinFiyat")?.value.trim() || "";
            filtreState.max_fiyat = document.getElementById("fMaxFiyat")?.value.trim() || "";
            filtreState.min_yil = document.getElementById("fMinYil")?.value.trim() || "";
            filtreState.max_yil = document.getElementById("fMaxYil")?.value.trim() || "";
            filtreState.min_km = document.getElementById("fMinKm")?.value.trim() || "";
            filtreState.max_km = document.getElementById("fMaxKm")?.value.trim() || "";
            filtreState.yakit = document.getElementById("fYakit")?.value || "";
            filtreState.vites = document.getElementById("fVites")?.value || "";
            filtreState.kasa = document.getElementById("fKasa")?.value || "";
            filtreState.hasar = document.getElementById("fHasar")?.value || "";
            filtreState.min_m2 = document.getElementById("fMinM2")?.value.trim() || "";
            filtreState.max_m2 = document.getElementById("fMaxM2")?.value.trim() || "";
            filtreState.kredi = !!document.getElementById("fKredi")?.checked;
            filtreState.takas = !!document.getElementById("fTakas")?.checked;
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
            this.textContent = sb.classList.contains("open") ? "✕ Filtreleri Gizle" : "⚙ Kategori ve Filtreler";
        }
    });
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
            selectDoldur(paketEl, [], mo ? "Paket seçiniz (opsiyonel)" : "Önce model seçiniz", seciliPaket, "paketDigerWrap", "paket_diger");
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
        selectDoldur(paketEl, benzersiz, "Paket / Donanım Seçiniz", seciliPaket, "paketDigerWrap", "paket_diger");

        // Otomatik yakıt / kasa önerisi (boşsa doldur)
        if (yakitEl && !yakitEl.value && motorBilgi.yakit) yakitEl.value = motorBilgi.yakit;
        if (kasaEl && !kasaEl.value && motorBilgi.kasa) kasaEl.value = motorBilgi.kasa;
    }

    function modelleriYenile(seciliModel = "", seciliPaket = "") {
        const m = markaEl.value;
        const s = seriEl.value;
        if (!s || s === "__diger__" || !kat[m] || !kat[m][s]) {
            modelEl.disabled = !s;
            selectDoldur(modelEl, [], s ? "Model / motor yazınız" : "Önce seri seçiniz", seciliModel, "modelDigerWrap", "model_diger");
            paketleriYenile(seciliPaket);
            return;
        }
        const modeller = Object.keys(kat[m][s]).sort((a, b) => a.localeCompare(b, "tr"));
        modelEl.disabled = false;
        selectDoldur(modelEl, modeller, "Model / Motor Seçiniz (örn: 1.4 D-4D)", seciliModel, "modelDigerWrap", "model_diger");
        paketleriYenile(seciliPaket);
    }

    function serileriYenile(seciliSeri = "", seciliModel = "", seciliPaket = "") {
        const m = markaEl.value;
        if (!m || m === "__diger__" || !kat[m]) {
            seriEl.disabled = !m;
            selectDoldur(seriEl, [], m ? "Seri yazınız" : "Önce marka seçiniz", seciliSeri, "seriDigerWrap", "seri_diger");
            modelleriYenile(seciliModel, seciliPaket);
            return;
        }
        const seriler = Object.keys(kat[m]).sort((a, b) => a.localeCompare(b, "tr"));
        seriEl.disabled = false;
        selectDoldur(seriEl, seriler, "Seri Seçiniz (örn: Auris)", seciliSeri, "seriDigerWrap", "seri_diger");
        modelleriYenile(seciliModel, seciliPaket);
    }

    selectDoldur(markaEl, markalar, "Marka Seçiniz (örn: Toyota)", initMarka, "markaDigerWrap", "marka_diger");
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
        ipucu: "İyi bir araç başlığında marka, seri, motor/model ve paket bilgisine yer verin.",
    },
    Daire: {
        baslik: "Örn: Kozan Merkezde Satılık 3+1 Doğalgazlı Daire",
        fiyat: "Örn: 2750000",
        aciklama: "Daire hakkında detaylı bilgi yazınız (cephe, oda düzeni, site özellikleri, ulaşım, okul/market yakınlığı, kredi durumu)...",
        ipucu: "İyi bir daire başlığında konum, satılık/kiralık durumu ve oda sayısını belirtin.",
    },
    Ev: {
        baslik: "Örn: Bahçeli Müstakil Ev 3+1 Geniş Avlulu",
        fiyat: "Örn: 3500000",
        aciklama: "Müstakil ev hakkında detaylı bilgi yazınız (arsa payı, bahçe/avlu, tadilat durumu, ısıtma, konum, ulaşım)...",
        ipucu: "İyi bir ev başlığında konum, müstakil/villa tipi ve öne çıkan özellikleri yazın.",
    },
    Dukkan: {
        baslik: "Örn: Sanayide Satılık 130 m² Cadde Cepheli Dükkan",
        fiyat: "Örn: 4500000",
        aciklama: "İş yeri hakkında detaylı bilgi yazınız (cephe, tavan yüksekliği, depo/ofis bölümü, kiracı durumu, araç park imkanı)...",
        ipucu: "İyi bir iş yeri başlığında konum, metrekare ve iş yeri tipini belirtin.",
    },
    Arsa: {
        baslik: "Örn: Konut İmarlı Köşe Parsel Satılık Arsa",
        fiyat: "Örn: 2000000",
        aciklama: "Arsa hakkında detaylı bilgi yazınız (imar durumu, ada/parsel bilgisi, cephe, altyapı, yola yakınlık, kat karşılığı durumu)...",
        ipucu: "İyi bir arsa başlığında imar durumu, metrekare veya köşe/yatırımlık özelliğini yazın.",
    },
    Tarla: {
        baslik: "Örn: Yol Kenarı Bağ Yapımına Uygun Satılık Tarla",
        fiyat: "Örn: 1500000",
        aciklama: "Tarla hakkında detaylı bilgi yazınız (toprak yapısı, sulama imkanı, elektrik/yol durumu, ağaç/ekili ürün bilgisi, konum)...",
        ipucu: "İyi bir tarla başlığında konum, dönüm/m², yol veya sulama bilgisini belirtin.",
    },
};

function formKategoriPanelleriniAyarla() {
    const katEl = document.getElementById("kategori_secim");
    if (!katEl) return;
    const kat = kategoriNormalize(katEl.value);

    const paneller = {
        "alan-otomobil": kat === "Otomobil",
        "alan-emlak": kat === "Daire" || kat === "Ev",
        "alan-dukkan": kat === "Dukkan",
        "alan-arsa": kat === "Arsa" || kat === "Tarla",
    };

    Object.entries(paneller).forEach(([id, acik]) => {
        const el = document.getElementById(id);
        if (el) el.style.display = acik ? "block" : "none";
    });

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

    // Arsa vs Tarla özel alanları
    if (kat === "Arsa" || kat === "Tarla") {
        const arsaOzel = document.querySelectorAll(".arsa-only");
        arsaOzel.forEach((el) => {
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

/* =====================================================================
   DOM HAZIR
   ===================================================================== */
document.addEventListener("DOMContentLoaded", function () {
    // Ana sayfa
    if (document.getElementById("ilanSonucAlani")) {
        anaSayfaBaslat();
    }

    // İlan ekle / güncelle formu
    const katEl = document.getElementById("kategori_secim");
    if (katEl) {
        katEl.addEventListener("change", formKategoriPanelleriniAyarla);
        formKategoriPanelleriniAyarla();
        aracKaskadBaslat(window.MEVCUT_ARAC || {});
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
