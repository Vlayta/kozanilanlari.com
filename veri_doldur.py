# -*- coding: utf-8 -*-
"""
KOZAN İLANLARI - VERİ DOLDURMA / SEED
--------------------------------------
Bu betik mevcut veriler.db içine:

1) Türkiye il -> ilçe -> mahalle verisini
   PTT tabanlı güncel açık veri kaynağından,
2) Araç marka -> seri(model ailesi) -> model(generation) -> paket(engine)
   verisini açık araç veri setinden

toplu olarak ekler.

KULLANIM:
    python veri_doldur.py

ÖNEMLİ:
- veriler.db'yi silmez.
- Mevcut ilanları silmez.
- Konum ve araç referans verilerini yeniler/ekler.
- İlk çalıştırmada internet bağlantısı gerekir.
- Araç veri kaynağı küreseldir; Türkiye'de satılmayan bazı markalar bulunabilir.
  Bu nedenle araç markaları daha sonra Türkiye pazarına göre filtrelenebilir.
"""

import json
import os
import re
import sqlite3
import sys
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "veriler.db"

ADDRESS_URL = (
    "https://raw.githubusercontent.com/"
    "cyaxaress/turkiye-il-ilce-mah/main/"
    "PTT/ptt_il_ilce_mahalle.json"
)

VEHICLE_URL = (
    "https://raw.githubusercontent.com/"
    "gor3a/vehicle-makes-models/main/"
    "data/json/all.json"
)

TIMEOUT = 120

# Uygulamaya başlangıçta dahil edilecek ana araç markaları.
# Kaynakta varsa tüm model nesilleri ve motor varyantları içeri alınır.
# Kaynakta olmayan marka daha sonra ayrıca eklenebilir.
TERCIH_EDILEN_MARKALAR = {
    "Alfa Romeo",
    "Audi",
    "BMW",
    "Chevrolet",
    "Fiat",
    "Ford",
    "Honda",
    "Hyundai",
    "Isuzu",
    "Jaguar",
    "Jeep",
    "Kia",
    "Land Rover",
    "Lexus",
    "Mazda",
    "Mercedes-Benz",
    "MINI",
    "Mitsubishi",
    "Nissan",
    "Peugeot",
    "Porsche",
    "Renault",
    "Suzuki",
    "Tesla",
    "Toyota",
    "Volvo",
    "Citroen",
    "Cupra",
    "Dacia",
    "DS",
    "MG",
    "Opel",
    "SEAT",
    "Skoda",
    "Volkswagen",
    "Chery",
    "Tofaş",
    "Saab",
    "Smart",
    "Subaru",
    "Maserati",
    "Ferrari",
    "Lamborghini",
    "Bentley",
    "Aston Martin",
    "Rolls-Royce",
    "McLaren",
    "KTM",
    "Yamaha",
    "Kawasaki",
    "Dodge",
    "Ram",
    "GMC",
    "Cadillac",
    "Chrysler",
    "Hummer",
    "Infiniti",
    "Genesis",
    "BYD",
    "Omoda",
    "Jaecoo",
    "Leapmotor",
    "Seres",
    "Skywell",
    "Togg",
    "Hongqi",
    "Isuzu",
    "Fuso",
    "MAN",
    "Scania",
    "DAF",
    "Iveco",
}


def slugify(text):
    text = str(text or "").strip().lower()
    text = (
        text.replace("ç", "c")
        .replace("ğ", "g")
        .replace("ı", "i")
        .replace("ö", "o")
        .replace("ş", "s")
        .replace("ü", "u")
        .replace("İ", "i")
        .replace("Ş", "s")
        .replace("Ğ", "g")
        .replace("Ç", "c")
        .replace("Ö", "o")
        .replace("Ü", "u")
    )
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def indir_json(url, etiket):
    print(f"\n→ {etiket} indiriliyor...")
    print(url)

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Kozan-Ilanlari/1.0"
        },
    )

    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        ham = response.read()

    print(f"✓ {etiket}: {len(ham) / 1024 / 1024:.2f} MB")

    try:
        return json.loads(ham.decode("utf-8"))
    except UnicodeDecodeError:
        return json.loads(ham.decode("utf-8-sig"))


def tablo_sayisi(cur, tablo):
    cur.execute(f'SELECT COUNT(*) AS n FROM "{tablo}"')
    return int(cur.fetchone()["n"])


def sutun_var_mi(cur, tablo, sutun):
    cur.execute(f'PRAGMA table_info("{tablo}")')
    return any(row["name"] == sutun for row in cur.fetchall())


def sutun_ekle(cur, tablo, sutun, tanim):
    if not sutun_var_mi(cur, tablo, sutun):
        cur.execute(
            f'ALTER TABLE "{tablo}" ADD COLUMN "{sutun}" {tanim}'
        )


def tablo_yapisi_hazirla(cur):
    # Mevcut veritabanındaki arac_paketleri yapısını,
    # gerçek 4 kademeli seçim için genişletiyoruz.
    sutun_ekle(
        cur,
        "arac_paketleri",
        "model",
        "TEXT DEFAULT ''",
    )

    sutun_ekle(
        cur,
        "arac_paketleri",
        "yil_baslangic",
        "INTEGER",
    )

    sutun_ekle(
        cur,
        "arac_paketleri",
        "yil_bitis",
        "INTEGER",
    )

    sutun_ekle(
        cur,
        "arac_paketleri",
        "motor_hacmi",
        "INTEGER",
    )

    sutun_ekle(
        cur,
        "arac_paketleri",
        "motor_gucu",
        "INTEGER",
    )

    # API / filtreleme için indexler.
    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_arac_paketleri_model
        ON arac_paketleri(model)
        """
    )

    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_arac_paketleri_seri_model
        ON arac_paketleri(seri_id, model)
        """
    )


def temizle_referans_verileri(cur):
    """
    Sadece referans tablolarını temizler.

    İlanlar, kullanıcılar, fotoğraflar vb. korunur.
    """
    print("\n→ Eski referans verileri temizleniyor...")

    cur.execute("DELETE FROM konumlar")
    cur.execute("DELETE FROM arac_paketleri")
    cur.execute("DELETE FROM arac_serileri")
    cur.execute("DELETE FROM arac_markalari")

    print("✓ Konum ve araç referans tabloları temizlendi.")


def konumlari_doldur(cur, veri):
    if not isinstance(veri, list):
        raise ValueError("Adres verisi beklenen JSON liste biçiminde değil.")

    il_sayisi = 0
    ilce_sayisi = 0
    mahalle_sayisi = 0

    for il in veri:
        il_adi = str(il.get("il_adi") or "").strip()
        il_slug = str(il.get("il_slug") or slugify(il_adi)).strip()

        if not il_adi:
            continue

        il_sayisi += 1

        for ilce in il.get("ilceler") or []:
            ilce_adi = str(ilce.get("ilce_adi") or "").strip()
            ilce_slug = str(
                ilce.get("ilce_slug") or slugify(ilce_adi)
            ).strip()

            if not ilce_adi:
                continue

            ilce_sayisi += 1

            for mahalle in ilce.get("mahalleler") or []:
                mahalle_adi = str(
                    mahalle.get("mahalle_adi") or ""
                ).strip()

                if not mahalle_adi:
                    continue

                mahalle_slug = str(
                    mahalle.get("mahalle_slug")
                    or slugify(mahalle_adi)
                ).strip()

                posta_kodu = str(
                    mahalle.get("posta_kodu") or ""
                ).strip()

                # Mevcut konumlar tablosunda posta kodu kolonu
                # olmadığı için posta kodunu adres kaydına değil,
                # sistemin temel hiyerarşisine odaklanıyoruz.
                # Posta kodu daha sonra ayrıca eklenebilir.

                cur.execute(
                    """
                    INSERT OR IGNORE INTO konumlar
                    (
                        il,
                        ilce,
                        mahalle,
                        il_slug,
                        ilce_slug,
                        mahalle_slug,
                        latitude,
                        longitude,
                        aktif
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
                    """,
                    (
                        il_adi,
                        ilce_adi,
                        mahalle_adi,
                        il_slug,
                        ilce_slug,
                        mahalle_slug,
                        None,
                        None,
                    ),
                )

                mahalle_sayisi += 1

    return il_sayisi, ilce_sayisi, mahalle_sayisi


def marka_id_getir(cur, ad):
    cur.execute(
        """
        SELECT id
        FROM arac_markalari
        WHERE LOWER(ad)=LOWER(?)
        LIMIT 1
        """,
        (ad,),
    )
    row = cur.fetchone()

    if row:
        return int(row["id"])

    cur.execute(
        """
        INSERT INTO arac_markalari
        (ad, slug, aktif)
        VALUES (?, ?, 1)
        """,
        (ad, slugify(ad)),
    )

    return int(cur.lastrowid)


def seri_id_getir(cur, marka_id, ad):
    cur.execute(
        """
        SELECT id
        FROM arac_serileri
        WHERE marka_id=? AND LOWER(ad)=LOWER(?)
        LIMIT 1
        """,
        (marka_id, ad),
    )
    row = cur.fetchone()

    if row:
        return int(row["id"])

    cur.execute(
        """
        INSERT INTO arac_serileri
        (marka_id, ad, slug, aktif)
        VALUES (?, ?, ?, 1)
        """,
        (
            marka_id,
            ad,
            slugify(ad),
        ),
    )

    return int(cur.lastrowid)


def metin_temiz(value):
    return str(value or "").strip()


def ilk_sayi(value):
    """
    '1.8L', '1600 cc', '140 HP' gibi metinlerden ilk sayıyı alır.
    """
    if value is None:
        return None

    match = re.search(r"(\d+(?:[.,]\d+)?)", str(value))

    if not match:
        return None

    raw = match.group(1).replace(",", ".")

    try:
        return float(raw)
    except ValueError:
        return None


def yuvarla_int(value):
    try:
        return int(round(float(value)))
    except (TypeError, ValueError):
        return None


def model_adi_normalize(model):
    """
    Kaynaktaki model adını kullanıcı tarafında daha okunabilir
    bir seri adı olarak kullanır.
    """
    return metin_temiz(model)


def motor_hacmi_ve_gucu(engine):
    displacement = engine.get("displacementCc")
    power = engine.get("powerHp")

    return (
        yuvarla_int(displacement),
        yuvarla_int(power),
    )


def araclari_doldur(cur, veri):
    """
    Kaynak:
      Marka
        -> model = serimiz
          -> generation = modelimiz
            -> engine = paketimiz

    Bizim mevcut şemamız:
      arac_markalari
      arac_serileri.ad       = kaynak model
      arac_paketleri.model   = kaynak generation
      arac_paketleri.ad      = kaynak engine label

    Böylece seçim akışı gerçek anlamda:
      Marka -> Seri -> Model -> Paket
    olur.
    """

    if not isinstance(veri, list):
        raise ValueError("Araç verisi beklenen liste biçiminde değil.")

    toplam_marka = 0
    toplam_seri = 0
    toplam_model = 0
    toplam_paket = 0

    tercih_lower = {
        metin_temiz(x).lower()
        for x in TERCIH_EDILEN_MARKALAR
    }

    for marka_grubu in veri:
        for marka_obj in marka_grubu.get("makes") or []:
            marka_adi = metin_temiz(
                marka_obj.get("name")
            )

            if not marka_adi:
                continue

            # Kaynakta yoksa tercih listemizde değilse atla.
            # Ancak Türkçe/Türkiye pazarındaki mevcut markaları
            # tercih listesiyle mümkün olduğunca koruyoruz.
            if (
                marka_adi.lower() not in tercih_lower
            ):
                continue

            marka_id = marka_id_getir(
                cur,
                marka_adi,
            )

            toplam_marka += 1

            for model_obj in marka_obj.get("models") or []:
                kaynak_model = model_adi_normalize(
                    model_obj.get("name")
                )

                if not kaynak_model:
                    continue

                seri_id = seri_id_getir(
                    cur,
                    marka_id,
                    kaynak_model,
                )

                toplam_seri += 1

                for generation in model_obj.get(
                    "generations"
                ) or []:
                    generation_adi = metin_temiz(
                        generation.get("name")
                    )

                    if not generation_adi:
                        continue

                    toplam_model += 1

                    yil_baslangic = generation.get(
                        "yearStart"
                    )

                    yil_bitis = generation.get(
                        "yearEnd"
                    )

                    kasa_tipi = metin_temiz(
                        generation.get("bodyType")
                    )

                    for engine in generation.get(
                        "engines"
                    ) or []:
                        engine_label = metin_temiz(
                            engine.get("label")
                        )

                        if not engine_label:
                            continue

                        yakit = metin_temiz(
                            engine.get("fuelType")
                        )

                        vites = metin_temiz(
                            engine.get("transmission")
                        )

                        motor_hacmi, motor_gucu = (
                            motor_hacmi_ve_gucu(
                                engine
                            )
                        )

                        # Aynı seri + model + paket kombinasyonu
                        # varsa tekrar yazma.
                        cur.execute(
                            """
                            SELECT id
                            FROM arac_paketleri
                            WHERE seri_id=?
                              AND model=?
                              AND ad=?
                            LIMIT 1
                            """,
                            (
                                seri_id,
                                generation_adi,
                                engine_label,
                            ),
                        )

                        if cur.fetchone():
                            continue

                        cur.execute(
                            """
                            INSERT INTO arac_paketleri
                            (
                                seri_id,
                                ad,
                                slug,
                                model,
                                motor,
                                yakit,
                                vites,
                                kasa_tipi,
                                aktif,
                                yil_baslangic,
                                yil_bitis,
                                motor_hacmi,
                                motor_gucu
                            )
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1,
                                    ?, ?, ?, ?)
                            """,
                            (
                                seri_id,
                                engine_label,
                                slugify(
                                    f"{generation_adi}-{engine_label}"
                                ),
                                generation_adi,
                                engine_label,
                                yakit,
                                vites,
                                kasa_tipi,
                                yil_baslangic,
                                yil_bitis,
                                motor_hacmi,
                                motor_gucu,
                            ),
                        )

                        toplam_paket += 1

    return (
        toplam_marka,
        toplam_seri,
        toplam_model,
        toplam_paket,
    )


def goster(cur):
    cur.execute("SELECT COUNT(*) AS n FROM konumlar")
    konum = cur.fetchone()["n"]

    cur.execute("SELECT COUNT(*) AS n FROM arac_markalari")
    marka = cur.fetchone()["n"]

    cur.execute("SELECT COUNT(*) AS n FROM arac_serileri")
    seri = cur.fetchone()["n"]

    cur.execute("SELECT COUNT(*) AS n FROM arac_paketleri")
    paket = cur.fetchone()["n"]

    print("\n" + "=" * 65)
    print("REFERANS VERİ SONUCU")
    print("=" * 65)
    print(f"Konum kaydı          : {konum:,}")
    print(f"Araç markası         : {marka:,}")
    print(f"Araç seri/model ailesi: {seri:,}")
    print(f"Araç paket/motor     : {paket:,}")
    print("=" * 65)


def main():
    print("\n" + "=" * 65)
    print("KOZAN İLANLARI - REFERANS VERİLERİ DOLDURMA")
    print("=" * 65)
    print(f"Veritabanı: {DB_PATH}")

    if not DB_PATH.exists():
        print(
            "\nHATA: veriler.db bulunamadı."
            "\nÖnce:"
            "\n    python veritabanini_kur.py"
            "\nçalıştırmalısınız."
        )
        return 1

    try:
        adres_verisi = indir_json(
            ADDRESS_URL,
            "Türkiye il / ilçe / mahalle verisi",
        )

        arac_verisi = indir_json(
            VEHICLE_URL,
            "Araç marka / model / nesil / motor verisi",
        )

    except Exception as hata:
        print("\nHATA: Veri kaynağı indirilemedi.")
        print(hata)
        print(
            "\nİnternet bağlantınızı kontrol edip tekrar çalıştırın."
        )
        return 1

    baglanti = sqlite3.connect(
        DB_PATH,
        timeout=120,
    )

    baglanti.row_factory = sqlite3.Row

    baglanti.execute(
        "PRAGMA foreign_keys = ON"
    )

    try:
        cur = baglanti.cursor()

        tablo_yapisi_hazirla(cur)

        print("\n→ Eski referans verileri temizleniyor...")
        temizle_referans_verileri(cur)

        print("\n→ Türkiye konumları ekleniyor...")
        il_sayisi, ilce_sayisi, mahalle_sayisi = (
            konumlari_doldur(
                cur,
                adres_verisi,
            )
        )

        print(
            f"✓ {il_sayisi} il / "
            f"{ilce_sayisi} ilçe / "
            f"{mahalle_sayisi} mahalle işlendi."
        )

        print("\n→ Araç hiyerarşisi ekleniyor...")
        (
            marka_sayisi,
            seri_sayisi,
            model_sayisi,
            paket_sayisi,
        ) = araclari_doldur(
            cur,
            arac_verisi,
        )

        print(
            f"✓ {marka_sayisi} marka / "
            f"{seri_sayisi} seri / "
            f"{model_sayisi} model / "
            f"{paket_sayisi} paket işlendi."
        )

        baglanti.commit()

        goster(cur)

        print("\n✓ VERİ DOLDURMA TAMAMLANDI.")
        print(
            "\nArtık formda:"
            "\nİl → İlçe → Mahalle"
            "\nve"
            "\nMarka → Seri → Model → Paket"
            "\nverileri dinamik olarak kullanılabilir."
        )

        return 0

    except Exception as hata:
        baglanti.rollback()

        print("\n" + "=" * 65)
        print("VERİ DOLDURMA HATASI")
        print("=" * 65)
        print(hata)

        return 1

    finally:
        baglanti.close()


if __name__ == "__main__":
    sys.exit(main())