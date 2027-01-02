/* =====================================================================
   BOYALI / DEĞİŞEN PARÇA ARAÇ DİYAGRAMI (SVG)
   13 standart parça: Orijinal (O) -> Lokal Boyalı (L) -> Boyalı (B) -> Değişen (D)
   ===================================================================== */
"use strict";

const EKSPERTIZ_PARCALAR = [
    { key: "on_tampon", label: "Ön Tampon" },
    { key: "kaput", label: "Motor Kaputu" },
    { key: "tavan", label: "Tavan" },
    { key: "bagaj", label: "Bagaj Kapağı" },
    { key: "arka_tampon", label: "Arka Tampon" },
    { key: "sol_on_camurluk", label: "Sol Ön Çamurluk" },
    { key: "sol_on_kapi", label: "Sol Ön Kapı" },
    { key: "sol_arka_kapi", label: "Sol Arka Kapı" },
    { key: "sol_arka_camurluk", label: "Sol Arka Çamurluk" },
    { key: "sag_on_camurluk", label: "Sağ Ön Çamurluk" },
    { key: "sag_on_kapi", label: "Sağ Ön Kapı" },
    { key: "sag_arka_kapi", label: "Sağ Arka Kapı" },
    { key: "sag_arka_camurluk", label: "Sağ Arka Çamurluk" },
];

const EKSPERTIZ_DURUM = {
    O: { kod: "O", ad: "Orijinal", renk: "#e2e6ec", stroke: "#aeb6c2", text: "" },
    L: { kod: "L", ad: "Lokal Boyalı", renk: "#f97316", stroke: "#c2410c", text: "L" },
    B: { kod: "B", ad: "Boyalı", renk: "#3b82f6", stroke: "#1d4ed8", text: "B" },
    D: { kod: "D", ad: "Değişen", renk: "#ef4444", stroke: "#b91c1c", text: "D" },
};

const EKSPERTIZ_SIRA = ["O", "L", "B", "D"];

function ekspertizBadge(cx, cy, kod) {
    if (!kod || kod === "O") return "";
    return `
        <g pointer-events="none">
            <circle cx="${cx}" cy="${cy}" r="12" fill="#ffffff" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
            <text x="${cx}" y="${cy + 4.5}" text-anchor="middle" font-size="12" font-weight="800" fill="${EKSPERTIZ_DURUM[kod].renk}">${kod}</text>
        </g>
    `;
}

function ekspertizSvgOlustur(durumMap, interactive) {
    const k = (key) => (EKSPERTIZ_DURUM[durumMap[key]] ? durumMap[key] : "O");
    const attr = (key) => {
        const d = EKSPERTIZ_DURUM[k(key)];
        const label = EKSPERTIZ_PARCALAR.find((p) => p.key === key)?.label || key;
        return `data-parca="${key}" fill="${d.renk}" stroke="${d.stroke}" stroke-width="1.5" class="eks-part${interactive ? " eks-clickable" : ""}"><title>${label}: ${d.ad}</title`;
    };

    // Tek parça <path> veya <rect> yardımcısı
    const p = (tag, geom, key, bx, by) => {
        const d = EKSPERTIZ_DURUM[k(key)];
        const label = EKSPERTIZ_PARCALAR.find((x) => x.key === key)?.label || key;
        return `<${tag} ${geom} data-parca="${key}" fill="${d.renk}" stroke="${d.stroke}" stroke-width="1.5" class="eks-part${interactive ? " eks-clickable" : ""}"><title>${label}: ${d.ad}</title></${tag}>${ekspertizBadge(bx, by, k(key))}`;
    };

    return `
    <svg viewBox="0 0 420 310" class="eks-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Araç boya ve değişen şeması">
        <text x="82" y="24" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">SOL</text>
        <text x="338" y="24" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">SAĞ</text>

        <!-- SOL PROFİL -->
        <g>
            <!-- Ön çamurluk -->
            ${p("path", 'd="M95 40 Q70 40 66 72 L62 118 L112 118 Q116 74 106 44 Z"', "sol_on_camurluk", 90, 82)}
            <!-- Ön kapı -->
            ${p("path", 'd="M62 122 L114 122 L116 178 L60 178 Z"', "sol_on_kapi", 86, 150)}
            <rect x="98" y="132" width="12" height="36" rx="4" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" pointer-events="none"/>
            <!-- Arka kapı -->
            ${p("path", 'd="M60 182 L116 182 L114 234 L62 234 Z"', "sol_arka_kapi", 86, 208)}
            <rect x="98" y="190" width="12" height="34" rx="4" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" pointer-events="none"/>
            <!-- Arka çamurluk -->
            ${p("path", 'd="M62 238 L114 238 Q112 274 96 286 Q70 286 64 260 Z"', "sol_arka_camurluk", 92, 260)}
            <!-- Tekerlekler -->
            <circle cx="62" cy="76" r="19" fill="#64748b" pointer-events="none"/>
            <circle cx="62" cy="76" r="10" fill="#e2e8f0" pointer-events="none"/>
            <circle cx="62" cy="76" r="4" fill="#64748b" pointer-events="none"/>
            <circle cx="62" cy="252" r="19" fill="#64748b" pointer-events="none"/>
            <circle cx="62" cy="252" r="10" fill="#e2e8f0" pointer-events="none"/>
            <circle cx="62" cy="252" r="4" fill="#64748b" pointer-events="none"/>
        </g>

        <!-- ÜSTTEN GÖRÜNÜM (ORTA) -->
        <g>
            <!-- Ön Tampon -->
            ${p("path", 'd="M168 38 Q210 22 252 38 L256 60 Q210 50 164 60 Z"', "on_tampon", 210, 44)}
            <rect x="174" y="42" width="18" height="5" rx="2" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.8" pointer-events="none"/>
            <rect x="228" y="42" width="18" height="5" rx="2" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.8" pointer-events="none"/>

            <!-- Motor Kaputu -->
            ${p("path", 'd="M164 62 Q210 52 256 62 L262 114 Q210 108 158 114 Z"', "kaput", 210, 86)}

            <!-- Ön Cam -->
            <path d="M160 118 Q210 112 260 118 L252 146 Q210 142 168 146 Z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" pointer-events="none"/>

            <!-- Aynalar -->
            <ellipse cx="152" cy="126" rx="7" ry="4" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1" pointer-events="none"/>
            <ellipse cx="268" cy="126" rx="7" ry="4" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1" pointer-events="none"/>

            <!-- Tavan -->
            ${p("rect", 'x="168" y="148" width="84" height="62" rx="10"', "tavan", 210, 179)}

            <!-- Arka Cam -->
            <path d="M168 213 Q210 217 252 213 L258 234 Q210 240 162 234 Z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" pointer-events="none"/>

            <!-- Bagaj Kapağı -->
            ${p("path", 'd="M162 238 Q210 244 258 238 L256 274 Q210 280 164 274 Z"', "bagaj", 210, 258)}

            <!-- Arka Tampon -->
            ${p("path", 'd="M164 276 Q210 282 256 276 L252 292 Q210 302 168 292 Z"', "arka_tampon", 210, 286)}
        </g>

        <!-- SAĞ PROFİL -->
        <g>
            <!-- Ön çamurluk -->
            ${p("path", 'd="M325 40 Q350 40 354 72 L358 118 L308 118 Q304 74 314 44 Z"', "sag_on_camurluk", 330, 82)}
            <!-- Ön kapı -->
            ${p("path", 'd="M306 122 L358 122 L360 178 L304 178 Z"', "sag_on_kapi", 334, 150)}
            <rect x="310" y="132" width="12" height="36" rx="4" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" pointer-events="none"/>
            <!-- Arka kapı -->
            ${p("path", 'd="M304 182 L360 182 L358 234 L306 234 Z"', "sag_arka_kapi", 334, 208)}
            <rect x="310" y="190" width="12" height="34" rx="4" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" pointer-events="none"/>
            <!-- Arka çamurluk -->
            ${p("path", 'd="M306 238 L358 238 Q356 274 340 286 Q314 286 308 260 Z"', "sag_arka_camurluk", 328, 260)}
            <!-- Tekerlekler -->
            <circle cx="358" cy="76" r="19" fill="#64748b" pointer-events="none"/>
            <circle cx="358" cy="76" r="10" fill="#e2e8f0" pointer-events="none"/>
            <circle cx="358" cy="76" r="4" fill="#64748b" pointer-events="none"/>
            <circle cx="358" cy="252" r="19" fill="#64748b" pointer-events="none"/>
            <circle cx="358" cy="252" r="10" fill="#e2e8f0" pointer-events="none"/>
            <circle cx="358" cy="252" r="4" fill="#64748b" pointer-events="none"/>
        </g>
    </svg>`;
}

function ekspertizOzetHtml(durumMap) {
    const gruplar = { D: [], B: [], L: [] };
    let orijinalSayi = 0;

    EKSPERTIZ_PARCALAR.forEach((p) => {
        const kod = durumMap[p.key] || "O";
        if (gruplar[kod]) gruplar[kod].push(p.label);
        else orijinalSayi++;
    });

    const bloklar = [];
    if (gruplar.D.length) {
        bloklar.push(`
            <div class="eks-legend-col">
                <div class="eks-legend-title"><span class="eks-dot eks-d">D</span> Değişen parçalar</div>
                <ul>${gruplar.D.map((ad) => `<li>${ad}</li>`).join("")}</ul>
            </div>
        `);
    }
    if (gruplar.B.length) {
        bloklar.push(`
            <div class="eks-legend-col">
                <div class="eks-legend-title"><span class="eks-dot eks-b">B</span> Boyalı parçalar</div>
                <ul>${gruplar.B.map((ad) => `<li>${ad}</li>`).join("")}</ul>
            </div>
        `);
    }
    if (gruplar.L.length) {
        bloklar.push(`
            <div class="eks-legend-col">
                <div class="eks-legend-title"><span class="eks-dot eks-l">L</span> Lokal boyalı parçalar</div>
                <ul>${gruplar.L.map((ad) => `<li>${ad}</li>`).join("")}</ul>
            </div>
        `);
    }

    if (bloklar.length === 0) {
        return `<div class="eks-summary-ok">✓ Tüm ${EKSPERTIZ_PARCALAR.length} parça <strong>orijinal</strong> olarak işaretlenmiştir.</div>`;
    }

    return `
        <div class="eks-legend-grid">${bloklar.join("")}</div>
        <div class="eks-original-note">Diğer ${orijinalSayi} parça orijinal</div>
    `;
}

function ekspertizKur(containerId, hiddenInputId, initialJson, interactive) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let durumMap = {};
    try {
        const parsed = typeof initialJson === "string" ? JSON.parse(initialJson || "{}") : (initialJson || {});
        if (parsed && typeof parsed === "object") durumMap = parsed;
    } catch (_) {
        durumMap = {};
    }

    const hiddenEl = hiddenInputId ? document.getElementById(hiddenInputId) : null;
    const degisenCb = document.querySelector('input[name="degisen"]');
    const boyaCb = document.querySelector('input[name="boya"]');

    function render() {
        container.innerHTML = `
            <div class="eks-canvas">${ekspertizSvgOlustur(durumMap, interactive)}</div>
            ${interactive ? `
                <div class="eks-help">
                    Parçanın üzerine tıklayarak durumunu değiştirin:
                    <span class="eks-pill"><span class="eks-dot eks-o">O</span> Orijinal</span>
                    <span class="eks-pill"><span class="eks-dot eks-l">L</span> Lokal Boyalı</span>
                    <span class="eks-pill"><span class="eks-dot eks-b">B</span> Boyalı</span>
                    <span class="eks-pill"><span class="eks-dot eks-d">D</span> Değişen</span>
                    <button type="button" class="btn btn-outline btn-sm" id="eksResetBtn" style="margin-left:auto;">Tümünü Orijinal Yap</button>
                </div>
            ` : ""}
            <div class="eks-summary">${ekspertizOzetHtml(durumMap)}</div>
        `;

        if (hiddenEl) hiddenEl.value = JSON.stringify(durumMap);

        if (interactive) {
            container.querySelectorAll(".eks-clickable").forEach((el) => {
                el.addEventListener("click", function () {
                    const key = this.dataset.parca;
                    const mevcut = durumMap[key] || "O";
                    const sonraki = EKSPERTIZ_SIRA[(EKSPERTIZ_SIRA.indexOf(mevcut) + 1) % EKSPERTIZ_SIRA.length];
                    if (sonraki === "O") delete durumMap[key];
                    else durumMap[key] = sonraki;

                    // Otomatik checkbox senkronizasyonu
                    const hasD = Object.values(durumMap).includes("D");
                    const hasB = Object.values(durumMap).some((v) => v === "B" || v === "L");
                    if (degisenCb) degisenCb.checked = hasD;
                    if (boyaCb) boyaCb.checked = hasB;

                    render();
                });
            });

            document.getElementById("eksResetBtn")?.addEventListener("click", () => {
                durumMap = {};
                if (degisenCb) degisenCb.checked = false;
                if (boyaCb) boyaCb.checked = false;
                render();
            });
        }
    }

    render();
}

window.ekspertizKur = ekspertizKur;
