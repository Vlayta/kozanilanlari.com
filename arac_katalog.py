# -*- coding: utf-8 -*-
"""
Türkiye pazarına uygun 4 kademeli araç kataloğu:
Marka -> Seri -> Model (Motor / Versiyon) -> Paket (Donanım)

Örnek:
    Toyota -> Auris -> 1.4 D-4D -> Advance
    Volkswagen -> Golf -> 1.6 TDI -> Highline
    Fiat -> Egea Sedan -> 1.3 Multijet -> Urban
"""

import re


def slugify(metin):
    metin = str(metin or "").strip().lower()
    ceviri = str.maketrans("çğıöşüİ", "cgiosui")
    metin = metin.translate(ceviri)
    return re.sub(r"[^a-z0-9]+", "-", metin).strip("-")


# Yapı:
# {
#   "Marka": {
#     "Seri": {
#       "Motor/Alt Model": {
#         "yakit": "...",
#         "kasa": "...",
#         "paketler": [
#           ("Paket Adı", "Vites önerisi"), ...
#         ]
#       }
#     }
#   }
# }
ARAC_KATALOGU = {
    "Toyota": {
        "Auris": {
            "1.4 D-4D": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Advance", "Otomatik"),
                    ("Advance", "Manuel"),
                    ("Active", "Manuel"),
                    ("Active", "Otomatik"),
                    ("Comfort", "Manuel"),
                    ("Comfort Extra", "Manuel"),
                    ("Comfort Extra", "Otomatik"),
                    ("Elegant", "Manuel"),
                    ("Elegant", "Otomatik"),
                    ("Class", "Manuel"),
                    ("Life", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Premium", "Otomatik"),
                    ("SkyPack", "Otomatik"),
                ],
            },
            "1.6": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Advance", "Otomatik"),
                    ("Active", "Manuel"),
                    ("Comfort", "Manuel"),
                    ("Comfort Extra", "Otomatik"),
                    ("Elegant", "Otomatik"),
                    ("Life", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Premium", "Otomatik"),
                    ("SkyPack", "Otomatik"),
                ],
            },
            "1.33": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Life", "Manuel"),
                    ("Active", "Manuel"),
                    ("Comfort", "Manuel"),
                    ("Advance", "Manuel"),
                ],
            },
            "1.8 Hybrid": {
                "yakit": "Hibrit",
                "kasa": "Hatchback",
                "paketler": [
                    ("Advance", "Otomatik"),
                    ("Active", "Otomatik"),
                    ("Premium", "Otomatik"),
                    ("SkyPack", "Otomatik"),
                    ("Touch", "Otomatik"),
                ],
            },
            "1.2 T": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Active", "Otomatik"),
                    ("Advance", "Otomatik"),
                    ("SkyPack", "Otomatik"),
                ],
            },
        },
        "Corolla": {
            "1.4 D-4D": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Touch", "Otomatik"),
                    ("Advance", "Otomatik"),
                    ("Life", "Manuel"),
                    ("Comfort", "Manuel"),
                    ("Comfort Extra", "Otomatik"),
                    ("Elegant", "Manuel"),
                    ("Premium", "Otomatik"),
                    ("Active", "Otomatik"),
                ],
            },
            "1.6": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Life", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Advance", "Otomatik"),
                    ("Comfort Extra", "Otomatik"),
                    ("Elegant", "Otomatik"),
                    ("Vision", "Otomatik"),
                    ("Dream", "Otomatik"),
                    ("Flame", "Otomatik"),
                    ("Passion", "Otomatik"),
                ],
            },
            "1.5": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Vision", "Manuel"),
                    ("Vision", "Otomatik"),
                    ("Dream", "Otomatik"),
                    ("Dream X-Pack", "Otomatik"),
                    ("Flame", "Otomatik"),
                    ("Flame X-Pack", "Otomatik"),
                    ("Passion X-Pack", "Otomatik"),
                ],
            },
            "1.8 Hybrid": {
                "yakit": "Hibrit",
                "kasa": "Sedan",
                "paketler": [
                    ("Dream", "Otomatik"),
                    ("Dream X-Pack", "Otomatik"),
                    ("Flame", "Otomatik"),
                    ("Flame X-Pack", "Otomatik"),
                    ("Passion", "Otomatik"),
                    ("Passion X-Pack", "Otomatik"),
                ],
            },
            "1.33": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Life", "Manuel"),
                    ("Comfort", "Manuel"),
                ],
            },
        },
        "Corolla Cross": {
            "1.8 Hybrid": {
                "yakit": "Hibrit",
                "kasa": "SUV",
                "paketler": [
                    ("Flame", "Otomatik"),
                    ("Flame X-Pack", "Otomatik"),
                    ("Passion", "Otomatik"),
                    ("Passion X-Pack", "Otomatik"),
                ],
            },
        },
        "Yaris": {
            "1.0": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Life", "Manuel"),
                    ("Fun", "Manuel"),
                    ("Vision", "Manuel"),
                ],
            },
            "1.33": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Life", "Manuel"),
                    ("Fun", "Otomatik"),
                    ("Cool", "Otomatik"),
                    ("Style", "Otomatik"),
                ],
            },
            "1.5": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Dream", "Otomatik"),
                    ("Flame", "Otomatik"),
                    ("Passion", "Otomatik"),
                ],
            },
            "1.5 Hybrid": {
                "yakit": "Hibrit",
                "kasa": "Hatchback",
                "paketler": [
                    ("Dream", "Otomatik"),
                    ("Flame", "Otomatik"),
                    ("Passion X-Pack", "Otomatik"),
                    ("GR Sport", "Otomatik"),
                ],
            },
            "1.4 D-4D": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Terra", "Manuel"),
                    ("Sol", "Manuel"),
                    ("Fun", "Manuel"),
                    ("Style", "Manuel"),
                ],
            },
        },
        "C-HR": {
            "1.2 T": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Advance", "Otomatik"),
                    ("Dynamic", "Otomatik"),
                    ("Diamond", "Otomatik"),
                ],
            },
            "1.8 Hybrid": {
                "yakit": "Hibrit",
                "kasa": "SUV",
                "paketler": [
                    ("Flame", "Otomatik"),
                    ("Passion", "Otomatik"),
                    ("Passion X-Pack", "Otomatik"),
                    ("Advance", "Otomatik"),
                    ("Diamond", "Otomatik"),
                ],
            },
        },
        "RAV4": {
            "2.0": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Comfort", "Otomatik"),
                    ("Extra", "Otomatik"),
                    ("Elegant", "Otomatik"),
                    ("Advance", "Otomatik"),
                ],
            },
            "2.5 Hybrid": {
                "yakit": "Hibrit",
                "kasa": "SUV",
                "paketler": [
                    ("Flame", "Otomatik"),
                    ("Passion", "Otomatik"),
                    ("Passion X-Pack", "Otomatik"),
                ],
            },
        },
        "Avensis": {
            "1.6": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Comfort", "Manuel"),
                    ("Comfort Extra", "Manuel"),
                    ("Elegant", "Otomatik"),
                    ("Advance", "Otomatik"),
                ],
            },
            "1.6 D-4D": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Comfort", "Manuel"),
                    ("Advance", "Manuel"),
                    ("Premium", "Manuel"),
                ],
            },
            "2.0 D-4D": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Elegant", "Otomatik"),
                    ("Premium", "Otomatik"),
                ],
            },
        },
        "Hilux": {
            "2.4 D-4D": {
                "yakit": "Dizel",
                "kasa": "Pickup",
                "paketler": [
                    ("Adventure", "Otomatik"),
                    ("Hi-Cruiser", "Otomatik"),
                    ("Active", "Manuel"),
                    ("Invincible", "Otomatik"),
                ],
            },
        },
        "Proace City": {
            "1.5 D": {
                "yakit": "Dizel",
                "kasa": "Minivan",
                "paketler": [
                    ("Dream", "Otomatik"),
                    ("Flame X-Pack", "Otomatik"),
                    ("Passion X-Pack", "Otomatik"),
                ],
            },
        },
    },
    "Fiat": {
        "Egea Sedan": {
            "1.3 Multijet": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Easy", "Manuel"),
                    ("Urban", "Manuel"),
                    ("Urban Plus", "Manuel"),
                    ("Lounge", "Manuel"),
                    ("Lounge Plus", "Manuel"),
                    ("Mirror", "Manuel"),
                ],
            },
            "1.4 Fire": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Easy", "Manuel"),
                    ("Urban", "Manuel"),
                    ("Lounge", "Manuel"),
                    ("Mirror", "Manuel"),
                    ("Street", "Manuel"),
                ],
            },
            "1.6 Multijet": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Easy", "Otomatik"),
                    ("Urban", "Otomatik"),
                    ("Urban Plus", "Otomatik"),
                    ("Lounge", "Otomatik"),
                    ("Lounge Plus", "Otomatik"),
                    ("Limited", "Otomatik"),
                ],
            },
            "1.5 T4 Hybrid": {
                "yakit": "Hibrit",
                "kasa": "Sedan",
                "paketler": [
                    ("Urban", "Otomatik"),
                    ("Lounge", "Otomatik"),
                    ("Limited", "Otomatik"),
                ],
            },
        },
        "Egea Cross": {
            "1.4 Fire": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Street", "Manuel"),
                    ("Urban", "Manuel"),
                    ("Lounge", "Manuel"),
                    ("Limited", "Manuel"),
                ],
            },
            "1.6 Multijet": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Urban", "Otomatik"),
                    ("Lounge", "Otomatik"),
                    ("Limited", "Otomatik"),
                ],
            },
        },
        "Fiorino": {
            "1.3 Multijet": {
                "yakit": "Dizel",
                "kasa": "Minivan",
                "paketler": [
                    ("Pop", "Manuel"),
                    ("Safeline", "Manuel"),
                    ("Premio", "Manuel"),
                    ("Emotion", "Manuel"),
                    ("Combi", "Manuel"),
                ],
            },
            "1.4 EKO": {
                "yakit": "Benzin & LPG",
                "kasa": "Minivan",
                "paketler": [
                    ("Pop", "Manuel"),
                    ("Safeline", "Manuel"),
                    ("Premio", "Manuel"),
                ],
            },
        },
        "Doblo": {
            "1.3 Multijet": {
                "yakit": "Dizel",
                "kasa": "Minivan",
                "paketler": [
                    ("Easy", "Manuel"),
                    ("Safeline", "Manuel"),
                    ("Premio", "Manuel"),
                    ("Premio Plus", "Manuel"),
                ],
            },
            "1.6 Multijet": {
                "yakit": "Dizel",
                "kasa": "Minivan",
                "paketler": [
                    ("Safeline", "Manuel"),
                    ("Premio", "Manuel"),
                    ("Premio Plus", "Manuel"),
                    ("Trekking", "Manuel"),
                ],
            },
        },
        "Linea": {
            "1.3 Multijet": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Active Plus", "Manuel"),
                    ("Pop", "Manuel"),
                    ("Urban", "Manuel"),
                    ("Lounge", "Manuel"),
                ],
            },
            "1.6 Multijet": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Urban", "Manuel"),
                    ("Lounge", "Manuel"),
                    ("Emotion", "Manuel"),
                ],
            },
        },
        "Punto": {
            "1.3 Multijet": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Pop", "Manuel"),
                    ("Easy", "Manuel"),
                    ("Lounge", "Manuel"),
                ],
            },
            "1.4 Fire": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Pop", "Manuel"),
                    ("Easy", "Manuel"),
                    ("Lounge", "Manuel"),
                ],
            },
        },
    },
    "Renault": {
        "Clio": {
            "1.0 TCe": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Icon", "Otomatik"),
                    ("Evolution", "Otomatik"),
                    ("Techno Esprit Alpine", "Otomatik"),
                ],
            },
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Icon", "Otomatik"),
                    ("Authentique", "Manuel"),
                    ("Expression", "Manuel"),
                ],
            },
            "1.2": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Manuel"),
                    ("Icon", "Otomatik"),
                ],
            },
        },
        "Megane": {
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Icon", "Otomatik"),
                    ("Expression", "Manuel"),
                    ("Privilege", "Otomatik"),
                ],
            },
            "1.3 TCe": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Joy Comfort", "Otomatik"),
                    ("Touch", "Otomatik"),
                    ("Icon", "Otomatik"),
                ],
            },
            "1.6": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Icon", "Otomatik"),
                    ("Dynamique", "Manuel"),
                ],
            },
        },
        "Fluence": {
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Otomatik"),
                    ("Touch Plus", "Otomatik"),
                    ("Icon", "Otomatik"),
                    ("Business", "Manuel"),
                    ("Expression", "Manuel"),
                ],
            },
        },
        "Symbol": {
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Manuel"),
                    ("Authentique", "Manuel"),
                    ("Expression", "Manuel"),
                ],
            },
            "0.9 TCe": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Joy", "Manuel"),
                    ("Touch", "Manuel"),
                ],
            },
        },
        "Captur": {
            "1.3 TCe": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Joy", "Otomatik"),
                    ("Touch", "Otomatik"),
                    ("Icon", "Otomatik"),
                ],
            },
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Touch", "Otomatik"),
                    ("Icon", "Otomatik"),
                    ("Outdoor", "Otomatik"),
                ],
            },
        },
        "Austral": {
            "1.3 TCe": {
                "yakit": "Hibrit",
                "kasa": "SUV",
                "paketler": [
                    ("Techno", "Otomatik"),
                    ("Techno Esprit Alpine", "Otomatik"),
                ],
            },
        },
    },
    "Volkswagen": {
        "Golf": {
            "1.6 TDI": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Midline Plus", "Manuel"),
                    ("Comfortline", "Otomatik"),
                    ("Highline", "Otomatik"),
                    ("Trendline", "Manuel"),
                ],
            },
            "1.4 TSI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Comfortline", "Otomatik"),
                    ("Highline", "Otomatik"),
                    ("Midline Plus", "Manuel"),
                ],
            },
            "1.0 eTSI": {
                "yakit": "Hibrit",
                "kasa": "Hatchback",
                "paketler": [
                    ("Impression", "Manuel"),
                    ("Life", "Otomatik"),
                    ("Style", "Otomatik"),
                    ("R-Line", "Otomatik"),
                ],
            },
            "1.5 eTSI": {
                "yakit": "Hibrit",
                "kasa": "Hatchback",
                "paketler": [
                    ("Life", "Otomatik"),
                    ("Style", "Otomatik"),
                    ("R-Line", "Otomatik"),
                ],
            },
        },
        "Passat": {
            "1.6 TDI": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Trendline", "Manuel"),
                    ("Comfortline", "Otomatik"),
                    ("Highline", "Otomatik"),
                    ("Impression", "Otomatik"),
                    ("Business", "Otomatik"),
                    ("Elegance", "Otomatik"),
                ],
            },
            "1.5 TSI": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Impression", "Otomatik"),
                    ("Business", "Otomatik"),
                    ("Elegance", "Otomatik"),
                ],
            },
            "2.0 TDI": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Comfortline", "Otomatik"),
                    ("Highline", "Otomatik"),
                    ("Elegance", "Otomatik"),
                ],
            },
        },
        "Polo": {
            "1.0 TSI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Impression", "Manuel"),
                    ("Life", "Otomatik"),
                    ("Style", "Otomatik"),
                ],
            },
            "1.4 TDI": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Trendline", "Manuel"),
                    ("Comfortline", "Otomatik"),
                ],
            },
        },
        "Tiguan": {
            "1.5 TSI": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Life", "Otomatik"),
                    ("Elegance", "Otomatik"),
                    ("R-Line", "Otomatik"),
                ],
            },
            "2.0 TDI": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Comfortline", "Otomatik"),
                    ("Highline", "Otomatik"),
                    ("R-Line", "Otomatik"),
                ],
            },
        },
        "Caddy": {
            "2.0 TDI": {
                "yakit": "Dizel",
                "kasa": "Minivan",
                "paketler": [
                    ("Impression", "Manuel"),
                    ("Life", "Otomatik"),
                    ("Style", "Otomatik"),
                ],
            },
            "1.6 TDI": {
                "yakit": "Dizel",
                "kasa": "Minivan",
                "paketler": [
                    ("Trendline", "Manuel"),
                    ("Comfortline", "Otomatik"),
                ],
            },
        },
    },
    "Honda": {
        "Civic": {
            "1.6 i-VTEC": {
                "yakit": "Benzin & LPG",
                "kasa": "Sedan",
                "paketler": [
                    ("Eco Elegance", "Otomatik"),
                    ("Eco Executive", "Otomatik"),
                    ("Elegance", "Otomatik"),
                    ("Executive", "Otomatik"),
                    ("Premium", "Manuel"),
                    ("Dream", "Manuel"),
                ],
            },
            "1.5 VTEC Turbo": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Elegance", "Otomatik"),
                    ("Executive+", "Otomatik"),
                    ("RS", "Otomatik"),
                    ("Sport", "Otomatik"),
                ],
            },
            "1.6 i-DTEC": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Elegance", "Otomatik"),
                    ("Executive", "Otomatik"),
                ],
            },
        },
        "City": {
            "1.5 i-VTEC": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Elegance", "Otomatik"),
                    ("Executive", "Otomatik"),
                ],
            },
        },
        "CR-V": {
            "1.5 VTEC Turbo": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Elegance", "Otomatik"),
                    ("Executive", "Otomatik"),
                    ("Executive+", "Otomatik"),
                ],
            },
        },
    },
    "Hyundai": {
        "i20": {
            "1.4 MPI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Jump", "Manuel"),
                    ("Jump", "Otomatik"),
                    ("Style", "Otomatik"),
                    ("Style Plus", "Otomatik"),
                    ("Elite", "Otomatik"),
                ],
            },
            "1.0 T-GDI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("Elite", "Otomatik"),
                ],
            },
            "1.4 CRDi": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Jump", "Manuel"),
                    ("Style", "Manuel"),
                    ("Elite", "Manuel"),
                ],
            },
        },
        "i10": {
            "1.0 MPI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Jump", "Manuel"),
                    ("Jump", "Otomatik"),
                    ("Style", "Otomatik"),
                ],
            },
            "1.2 MPI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("Elite", "Otomatik"),
                ],
            },
        },
        "Tucson": {
            "1.6 T-GDI": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Comfort", "Otomatik"),
                    ("Prime", "Otomatik"),
                    ("Prime Plus", "Otomatik"),
                    ("Elite", "Otomatik"),
                    ("Elite Plus", "Otomatik"),
                ],
            },
            "1.6 CRDi": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Prime", "Otomatik"),
                    ("Elite", "Otomatik"),
                    ("Elite Plus", "Otomatik"),
                ],
            },
        },
        "Bayon": {
            "1.4 MPI": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Jump", "Otomatik"),
                    ("Style", "Otomatik"),
                    ("Elite", "Otomatik"),
                ],
            },
        },
    },
    "Ford": {
        "Focus": {
            "1.5 TDCi": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Trend X", "Manuel"),
                    ("Trend X", "Otomatik"),
                    ("Titanium", "Otomatik"),
                    ("ST-Line", "Otomatik"),
                ],
            },
            "1.6 TDCi": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Trend X", "Manuel"),
                    ("Style", "Manuel"),
                    ("Titanium", "Manuel"),
                ],
            },
            "1.5 EcoBlue": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Trend X", "Otomatik"),
                    ("Titanium", "Otomatik"),
                    ("Active", "Otomatik"),
                ],
            },
        },
        "Fiesta": {
            "1.4 TDCi": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Trend", "Manuel"),
                    ("Titanium", "Manuel"),
                ],
            },
            "1.0 EcoBoost": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("Titanium", "Otomatik"),
                    ("ST-Line", "Otomatik"),
                ],
            },
        },
        "Tourneo Courier": {
            "1.5 TDCi": {
                "yakit": "Dizel",
                "kasa": "Minivan",
                "paketler": [
                    ("Trend", "Manuel"),
                    ("Deluxe", "Manuel"),
                    ("Titanium", "Manuel"),
                    ("Titanium Plus", "Manuel"),
                ],
            },
        },
        "Transit Custom": {
            "2.0 EcoBlue": {
                "yakit": "Dizel",
                "kasa": "Panelvan",
                "paketler": [
                    ("Trend", "Manuel"),
                    ("Deluxe", "Manuel"),
                    ("Titanium", "Otomatik"),
                ],
            },
        },
    },
    "Opel": {
        "Astra": {
            "1.6 CDTI": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Edition Plus", "Manuel"),
                    ("Business", "Otomatik"),
                    ("Dynamic", "Otomatik"),
                    ("Excellence", "Otomatik"),
                ],
            },
            "1.4 T": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Edition Plus", "Otomatik"),
                    ("Design", "Otomatik"),
                    ("Dynamic", "Otomatik"),
                ],
            },
            "1.2 T": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Edition", "Otomatik"),
                    ("Elegance", "Otomatik"),
                    ("GS Line", "Otomatik"),
                ],
            },
        },
        "Corsa": {
            "1.2": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Edition", "Manuel"),
                    ("Elegance", "Otomatik"),
                    ("Ultimate", "Otomatik"),
                    ("GS", "Otomatik"),
                ],
            },
            "1.3 CDTI": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Essentia", "Manuel"),
                    ("Enjoy", "Manuel"),
                ],
            },
        },
        "Crossland": {
            "1.2 T": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Essential", "Otomatik"),
                    ("Edition", "Otomatik"),
                    ("Elegance", "Otomatik"),
                ],
            },
        },
    },
    "Peugeot": {
        "208": {
            "1.2 PureTech": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Active", "Otomatik"),
                    ("Allure", "Otomatik"),
                    ("GT", "Otomatik"),
                ],
            },
        },
        "308": {
            "1.5 BlueHDi": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Active", "Otomatik"),
                    ("Allure", "Otomatik"),
                    ("GT", "Otomatik"),
                ],
            },
            "1.2 PureTech": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Active Prime", "Otomatik"),
                    ("Allure", "Otomatik"),
                    ("GT", "Otomatik"),
                ],
            },
        },
        "2008": {
            "1.2 PureTech": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Active", "Otomatik"),
                    ("Allure", "Otomatik"),
                    ("GT", "Otomatik"),
                ],
            },
            "1.5 BlueHDi": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Active", "Otomatik"),
                    ("Allure", "Otomatik"),
                    ("GT", "Otomatik"),
                ],
            },
        },
        "3008": {
            "1.5 BlueHDi": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Active Prime", "Otomatik"),
                    ("Allure", "Otomatik"),
                    ("GT", "Otomatik"),
                ],
            },
            "1.6 PureTech": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Active", "Otomatik"),
                    ("Allure", "Otomatik"),
                    ("GT Line", "Otomatik"),
                ],
            },
        },
    },
    "Skoda": {
        "Octavia": {
            "1.6 TDI": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Ambition", "Manuel"),
                    ("Optimal", "Otomatik"),
                    ("Style", "Otomatik"),
                    ("Style CR", "Otomatik"),
                ],
            },
            "1.0 e-TEC": {
                "yakit": "Hibrit",
                "kasa": "Sedan",
                "paketler": [
                    ("Elite", "Otomatik"),
                    ("Premium", "Otomatik"),
                ],
            },
            "1.5 e-TEC": {
                "yakit": "Hibrit",
                "kasa": "Sedan",
                "paketler": [
                    ("Elite", "Otomatik"),
                    ("Premium", "Otomatik"),
                    ("Prestige", "Otomatik"),
                ],
            },
        },
        "Superb": {
            "1.6 TDI": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Active", "Otomatik"),
                    ("Style", "Otomatik"),
                    ("Prestige", "Otomatik"),
                ],
            },
            "1.5 TSI": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Elite", "Otomatik"),
                    ("Premium", "Otomatik"),
                    ("Prestige", "Otomatik"),
                    ("L&K Crystal", "Otomatik"),
                ],
            },
        },
        "Fabia": {
            "1.0 TSI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Elite", "Otomatik"),
                    ("Premium", "Otomatik"),
                    ("Monte Carlo", "Otomatik"),
                ],
            },
        },
    },
    "Dacia": {
        "Duster": {
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Ambiance", "Manuel"),
                    ("Laureate", "Manuel"),
                    ("Comfort", "Manuel"),
                    ("Prestige", "Otomatik"),
                ],
            },
            "1.3 TCe": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Essential", "Manuel"),
                    ("Expression", "Otomatik"),
                    ("Journey", "Otomatik"),
                    ("Extreme", "Otomatik"),
                ],
            },
            "1.0 ECO-G": {
                "yakit": "Benzin & LPG",
                "kasa": "SUV",
                "paketler": [
                    ("Essential", "Manuel"),
                    ("Expression", "Manuel"),
                    ("Journey", "Manuel"),
                ],
            },
        },
        "Sandero Stepway": {
            "1.0 TCe": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Essential", "Manuel"),
                    ("Expression", "Otomatik"),
                    ("Extreme", "Otomatik"),
                ],
            },
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Stepway", "Manuel"),
                    ("Style", "Manuel"),
                ],
            },
        },
    },
    "BMW": {
        "3 Serisi": {
            "320i": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("First Edition Sport Line", "Otomatik"),
                    ("First Edition M Sport", "Otomatik"),
                    ("Sport Line", "Otomatik"),
                    ("Luxury Line", "Otomatik"),
                    ("M Sport", "Otomatik"),
                ],
            },
            "320d": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Sport Line", "Otomatik"),
                    ("Luxury Line", "Otomatik"),
                    ("M Sport", "Otomatik"),
                ],
            },
        },
        "5 Serisi": {
            "520i": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Luxury Line", "Otomatik"),
                    ("M Sport", "Otomatik"),
                    ("Executive", "Otomatik"),
                ],
            },
            "520d": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Luxury Line", "Otomatik"),
                    ("M Sport", "Otomatik"),
                ],
            },
        },
        "1 Serisi": {
            "116d": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Joy", "Otomatik"),
                    ("Sport Line", "Otomatik"),
                    ("M Sport", "Otomatik"),
                ],
            },
            "118i": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("First Edition Sport Line", "Otomatik"),
                    ("M Sport", "Otomatik"),
                ],
            },
        },
    },
    "Mercedes-Benz": {
        "C Serisi": {
            "C180": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("AMG", "Otomatik"),
                    ("Exclusive", "Otomatik"),
                    ("Avantgarde", "Otomatik"),
                    ("Fascination", "Otomatik"),
                ],
            },
            "C200": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("AMG", "Otomatik"),
                    ("Exclusive", "Otomatik"),
                ],
            },
            "C200 d": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("AMG", "Otomatik"),
                    ("Exclusive", "Otomatik"),
                    ("Comfort", "Otomatik"),
                ],
            },
        },
        "E Serisi": {
            "E200": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("AMG", "Otomatik"),
                    ("Exclusive", "Otomatik"),
                    ("Avantgarde", "Otomatik"),
                ],
            },
            "E220 d": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("AMG", "Otomatik"),
                    ("Exclusive", "Otomatik"),
                ],
            },
        },
        "A Serisi": {
            "A180": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("Urban", "Otomatik"),
                    ("AMG", "Otomatik"),
                ],
            },
            "A180 d": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("Progressive", "Otomatik"),
                    ("AMG", "Otomatik"),
                ],
            },
        },
    },
    "Audi": {
        "A3": {
            "35 TFSI": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Advanced", "Otomatik"),
                    ("S Line", "Otomatik"),
                    ("Dynamic", "Otomatik"),
                ],
            },
            "1.6 TDI": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Attraction", "Otomatik"),
                    ("Ambition", "Otomatik"),
                    ("Dynamic", "Otomatik"),
                    ("Design", "Otomatik"),
                ],
            },
        },
        "A4": {
            "2.0 TDI": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Design", "Otomatik"),
                    ("Dynamic", "Otomatik"),
                    ("S Line", "Otomatik"),
                ],
            },
            "40 TDI": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Advanced", "Otomatik"),
                    ("S Line", "Otomatik"),
                ],
            },
        },
        "A6": {
            "40 TDI": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Design", "Otomatik"),
                    ("Sport", "Otomatik"),
                ],
            },
        },
    },
    "Citroen": {
        "C-Elysee": {
            "1.5 BlueHDi": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Feel", "Manuel"),
                    ("Feel Bold", "Manuel"),
                    ("Shine", "Manuel"),
                ],
            },
            "1.6 HDi": {
                "yakit": "Dizel",
                "kasa": "Sedan",
                "paketler": [
                    ("Attraction", "Manuel"),
                    ("Confort", "Manuel"),
                    ("Exclusive", "Manuel"),
                ],
            },
        },
        "C3": {
            "1.2 PureTech": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Feel", "Manuel"),
                    ("Feel Bold", "Otomatik"),
                    ("Shine", "Otomatik"),
                ],
            },
        },
        "C4": {
            "1.2 PureTech": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Feel", "Otomatik"),
                    ("Shine", "Otomatik"),
                    ("Shine Bold", "Otomatik"),
                ],
            },
        },
    },
    "Nissan": {
        "Qashqai": {
            "1.5 dCi": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Visia", "Manuel"),
                    ("Tekna", "Otomatik"),
                    ("Skypack", "Otomatik"),
                    ("Black Edition", "Otomatik"),
                ],
            },
            "1.3 DIG-T": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Tekna", "Otomatik"),
                    ("Skypack", "Otomatik"),
                    ("Platinum", "Otomatik"),
                ],
            },
        },
        "Juke": {
            "1.0 DIG-T": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Tekna", "Otomatik"),
                    ("Platinum", "Otomatik"),
                ],
            },
        },
    },
    "Kia": {
        "Sportage": {
            "1.6 T-GDI": {
                "yakit": "Benzin",
                "kasa": "SUV",
                "paketler": [
                    ("Live", "Otomatik"),
                    ("Cool", "Otomatik"),
                    ("Elegance", "Otomatik"),
                    ("Prestige", "Otomatik"),
                ],
            },
            "1.6 CRDi": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Cool", "Otomatik"),
                    ("Elegance", "Otomatik"),
                    ("Prestige", "Otomatik"),
                ],
            },
        },
        "Ceed": {
            "1.5 T-GDI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Cool", "Otomatik"),
                    ("Elegance", "Otomatik"),
                ],
            },
        },
    },
    "Seat": {
        "Leon": {
            "1.5 eTSI": {
                "yakit": "Hibrit",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("FR", "Otomatik"),
                ],
            },
            "1.6 TDI": {
                "yakit": "Dizel",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("FR", "Otomatik"),
                ],
            },
        },
        "Ibiza": {
            "1.0 EcoTSI": {
                "yakit": "Benzin",
                "kasa": "Hatchback",
                "paketler": [
                    ("Style", "Otomatik"),
                    ("FR", "Otomatik"),
                ],
            },
        },
    },
    "Volvo": {
        "S60": {
            "2.0 B5": {
                "yakit": "Benzin",
                "kasa": "Sedan",
                "paketler": [
                    ("Inscription", "Otomatik"),
                    ("R-Design", "Otomatik"),
                ],
            },
        },
        "XC60": {
            "2.0 D4": {
                "yakit": "Dizel",
                "kasa": "SUV",
                "paketler": [
                    ("Momentum", "Otomatik"),
                    ("Inscription", "Otomatik"),
                    ("R-Design", "Otomatik"),
                ],
            },
        },
    },
    "Tofaş": {
        "Doğan": {
            "1.6": {
                "yakit": "Benzin & LPG",
                "kasa": "Sedan",
                "paketler": [
                    ("SLX", "Manuel"),
                    ("L", "Manuel"),
                    ("S", "Manuel"),
                ],
            },
        },
        "Şahin": {
            "1.6": {
                "yakit": "Benzin & LPG",
                "kasa": "Sedan",
                "paketler": [
                    ("1.6", "Manuel"),
                    ("S", "Manuel"),
                    ("1.4", "Manuel"),
                ],
            },
        },
        "Kartal": {
            "1.6": {
                "yakit": "Benzin & LPG",
                "kasa": "Station Wagon",
                "paketler": [
                    ("SLX", "Manuel"),
                    ("S", "Manuel"),
                ],
            },
        },
    },
    "Mitsubishi": {
        "L200": {
            "2.2 DI-D": {
                "yakit": "Dizel",
                "kasa": "Pickup",
                "paketler": [
                    ("Tornado", "Otomatik"),
                    ("Storm", "Manuel"),
                    ("Blizzard", "Otomatik"),
                ],
            },
            "2.4 DI-D": {
                "yakit": "Dizel",
                "kasa": "Pickup",
                "paketler": [
                    ("Invite", "Manuel"),
                    ("Intense", "Otomatik"),
                    ("Instylo", "Otomatik"),
                ],
            },
        },
    },
    "Isuzu": {
        "D-Max": {
            "1.9": {
                "yakit": "Dizel",
                "kasa": "Pickup",
                "paketler": [
                    ("V-Life", "Manuel"),
                    ("V-Go", "Manuel"),
                    ("V-Joy", "Otomatik"),
                    ("V-Cross", "Otomatik"),
                ],
            },
            "2.5": {
                "yakit": "Dizel",
                "kasa": "Pickup",
                "paketler": [
                    ("Limited", "Manuel"),
                    ("Premium", "Otomatik"),
                ],
            },
        },
    },
}

# Pickup/Ticari ek seriler mevcut markalara eklenir
ARAC_KATALOGU["Renault"]["Kangoo Multix"] = {
    "1.5 dCi": {
        "yakit": "Dizel",
        "kasa": "Van",
        "paketler": [
            ("Authentique", "Manuel"),
            ("Expression", "Manuel"),
            ("Extreme", "Manuel"),
            ("Joy", "Manuel"),
            ("Touch", "Otomatik"),
            ("Icon", "Otomatik"),
        ],
    },
}
ARAC_KATALOGU["Renault"]["Express"] = {
    "1.5 Blue dCi": {
        "yakit": "Dizel",
        "kasa": "Van",
        "paketler": [("Joy", "Manuel"), ("Touch", "Manuel")],
    },
}
ARAC_KATALOGU["Ford"]["Ranger"] = {
    "2.0 EcoBlue": {
        "yakit": "Dizel",
        "kasa": "Pickup",
        "paketler": [("XLT", "Otomatik"), ("Wildtrak", "Otomatik"), ("Limited", "Otomatik")],
    },
}
ARAC_KATALOGU["Volkswagen"]["Amarok"] = {
    "2.0 TDI": {
        "yakit": "Dizel",
        "kasa": "Pickup",
        "paketler": [("Life", "Otomatik"), ("Style", "Otomatik"), ("Aventura", "Otomatik")],
    },
    "3.0 V6 TDI": {
        "yakit": "Dizel",
        "kasa": "Pickup",
        "paketler": [("PanAmericana", "Otomatik"), ("Aventura", "Otomatik")],
    },
}
ARAC_KATALOGU["Volkswagen"]["Transporter"] = {
    "2.0 TDI": {
        "yakit": "Dizel",
        "kasa": "Van",
        "paketler": [("City Van", "Manuel"), ("Camlı Van", "Manuel"), ("Comfortline", "Otomatik")],
    },
}
ARAC_KATALOGU["Peugeot"]["Rifter"] = {
    "1.5 BlueHDi": {
        "yakit": "Dizel",
        "kasa": "Van",
        "paketler": [("Active", "Manuel"), ("Allure", "Otomatik"), ("GT", "Otomatik")],
    },
}
ARAC_KATALOGU["Citroen"]["Berlingo"] = {
    "1.5 BlueHDi": {
        "yakit": "Dizel",
        "kasa": "Van",
        "paketler": [("Feel", "Manuel"), ("Feel Bold", "Otomatik"), ("Shine", "Otomatik")],
    },
}

MAKINE_ALT_KATEGORILERI = {
    "Traktor": [
        "Tarla Traktörü",
        "Bahçe Traktörü",
        "Biçerdöver",
        "Römork / Ekipman",
        "Diğer Tarım Makinesi",
    ],
    "IsMakinesi": [
        "Kepçe / Ekskavatör",
        "Beko Loder (Kazıcı Yükleyici)",
        "Yükleyici (Loder)",
        "Forklift",
        "Greyder",
        "Dozer",
        "Vinç",
        "Silindir",
        "Telehandler",
        "Diğer İş Makinesi",
    ],
}

MAKINE_MARKALARI = {
    "Traktor": [
        "New Holland", "Massey Ferguson", "Tümosan", "Erkunt", "Hattat",
        "John Deere", "Case IH", "Deutz-Fahr", "Kubota", "Same",
        "Fiat", "Başak", "Landini", "Fendt", "Claas", "Diğer",
    ],
    "IsMakinesi": [
        "JCB", "Hidromek", "Caterpillar (CAT)", "Komatsu", "Hitachi",
        "Volvo", "Hyundai", "MST", "Liebherr", "Case",
        "Doosan", "Bobcat", "New Holland", "Manitou", "Linde", "Diğer",
    ],
}


def arac_katalogunu_yukle(imlec):
    """
    4 kademeli araç kataloğu tablolarını oluşturur ve idempotent olarak doldurur.
    """
    imlec.execute(
        """
        CREATE TABLE IF NOT EXISTS arac_markalari (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ad TEXT NOT NULL UNIQUE,
            slug TEXT NOT NULL,
            aktif INTEGER NOT NULL DEFAULT 1
        )
        """
    )

    imlec.execute(
        """
        CREATE TABLE IF NOT EXISTS arac_serileri (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            marka_id INTEGER NOT NULL,
            ad TEXT NOT NULL,
            slug TEXT NOT NULL,
            aktif INTEGER NOT NULL DEFAULT 1,
            UNIQUE (marka_id, ad),
            FOREIGN KEY (marka_id) REFERENCES arac_markalari(id) ON DELETE CASCADE
        )
        """
    )

    imlec.execute(
        """
        CREATE TABLE IF NOT EXISTS arac_motor_modelleri (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            seri_id INTEGER NOT NULL,
            ad TEXT NOT NULL,
            slug TEXT NOT NULL,
            yakit TEXT DEFAULT '',
            kasa_tipi TEXT DEFAULT '',
            aktif INTEGER NOT NULL DEFAULT 1,
            UNIQUE (seri_id, ad),
            FOREIGN KEY (seri_id) REFERENCES arac_serileri(id) ON DELETE CASCADE
        )
        """
    )

    imlec.execute(
        """
        CREATE TABLE IF NOT EXISTS arac_paketleri (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            motor_id INTEGER NOT NULL,
            ad TEXT NOT NULL,
            slug TEXT NOT NULL,
            vites TEXT DEFAULT '',
            aktif INTEGER NOT NULL DEFAULT 1,
            UNIQUE (motor_id, ad, vites),
            FOREIGN KEY (motor_id) REFERENCES arac_motor_modelleri(id) ON DELETE CASCADE
        )
        """
    )

    for marka_ad, seriler in ARAC_KATALOGU.items():
        imlec.execute(
            """
            INSERT OR IGNORE INTO arac_markalari (ad, slug, aktif)
            VALUES (?, ?, 1)
            """,
            (marka_ad, slugify(marka_ad)),
        )
        marka_id = imlec.execute(
            "SELECT id FROM arac_markalari WHERE ad=?",
            (marka_ad,),
        ).fetchone()[0]

        for seri_ad, motorlar in seriler.items():
            imlec.execute(
                """
                INSERT OR IGNORE INTO arac_serileri (marka_id, ad, slug, aktif)
                VALUES (?, ?, ?, 1)
                """,
                (marka_id, seri_ad, slugify(seri_ad)),
            )
            seri_id = imlec.execute(
                "SELECT id FROM arac_serileri WHERE marka_id=? AND ad=?",
                (marka_id, seri_ad),
            ).fetchone()[0]

            for motor_ad, motor_bilgi in motorlar.items():
                yakit = motor_bilgi.get("yakit", "")
                kasa = motor_bilgi.get("kasa", "")
                imlec.execute(
                    """
                    INSERT OR IGNORE INTO arac_motor_modelleri
                        (seri_id, ad, slug, yakit, kasa_tipi, aktif)
                    VALUES (?, ?, ?, ?, ?, 1)
                    """,
                    (seri_id, motor_ad, slugify(motor_ad), yakit, kasa),
                )
                motor_id = imlec.execute(
                    "SELECT id FROM arac_motor_modelleri WHERE seri_id=? AND ad=?",
                    (seri_id, motor_ad),
                ).fetchone()[0]

                for paket_ad, vites in motor_bilgi.get("paketler", []):
                    imlec.execute(
                        """
                        INSERT OR IGNORE INTO arac_paketleri
                            (motor_id, ad, slug, vites, aktif)
                        VALUES (?, ?, ?, ?, 1)
                        """,
                        (motor_id, paket_ad, slugify(paket_ad), vites),
                    )
