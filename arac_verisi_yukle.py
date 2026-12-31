import json
import sqlite3
import re

DB_YOLU = "veriler.db"


def slugify(metin):
    metin = str(metin).lower()
    metin = metin.translate(str.maketrans("çğıöşü", "cgiosu"))
    return re.sub(r"[^a-z0-9]+", "-", metin).strip("-")


with open("arac_verisi.json", "r", encoding="utf-8") as dosya:
    veriler = json.load(dosya)

baglanti = sqlite3.connect(DB_YOLU)

for marka in veriler:
    marka_ad = marka["ad"]

    baglanti.execute(
        """
        INSERT OR IGNORE INTO arac_markalari (ad, slug, aktif)
        VALUES (?, ?, 1)
        """,
        (marka_ad, slugify(marka_ad))
    )

    marka_id = baglanti.execute(
        "SELECT id FROM arac_markalari WHERE ad=?",
        (marka_ad,)
    ).fetchone()[0]

    for seri in marka.get("seriler", []):
        seri_ad = seri["ad"]

        baglanti.execute(
            """
            INSERT OR IGNORE INTO arac_serileri
            (marka_id, ad, slug, aktif)
            VALUES (?, ?, ?, 1)
            """,
            (marka_id, seri_ad, slugify(seri_ad))
        )

        seri_id = baglanti.execute(
            """
            SELECT id FROM arac_serileri
            WHERE marka_id=? AND ad=?
            """,
            (marka_id, seri_ad)
        ).fetchone()[0]

        for paket in seri.get("paketler", []):
            baglanti.execute(
                """
                INSERT OR IGNORE INTO arac_paketleri
                (seri_id, ad, slug, motor, yakit, vites, kasa_tipi, aktif)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1)
                """,
                (
                    seri_id,
                    paket["ad"],
                    slugify(paket["ad"]),
                    paket.get("motor", ""),
                    paket.get("yakit", ""),
                    paket.get("vites", ""),
                    paket.get("kasa_tipi", "")
                )
            )

baglanti.commit()
baglanti.close()

print("Araç markaları, serileri ve modelleri yüklendi.")