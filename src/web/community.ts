import { html, safeUrl, type Html } from "./html.js";

export interface ICommunityLink {
  name: string;
  /** nama ikon di public/vendor/icons, lihat scripts/build-assets.mjs */
  icon: "discord" | "github" | "instagram" | "tiktok";
  description: string;
  url: string;
}

// Isi `url` dengan alamat media sosialmu, lalu jalankan `npm run build`.
// Yang masih kosong tampil sebagai "Segera hadir".
export const communityLinks: ICommunityLink[] = [
  { name: "Instagram", icon: "instagram", description: "Kabar terbaru dari owner.", url: "" },
  { name: "TikTok", icon: "tiktok", description: "Cuplikan dan rekomendasi anime.", url: "" },
  { name: "Discord", icon: "discord", description: "Ngobrol dan request anime.", url: "" },
  { name: "GitHub", icon: "github", description: "Kode di balik DEXTREAM.", url: "" },
];

export function communitySection(links: ICommunityLink[] = communityLinks): Html {
  const cards = links.map((link) => {
    const url = safeUrl(link.url);
    const content = html`<span class="community-icon"><span class="icon icon-${link.icon}"></span></span>
  <strong>${link.name}</strong>
  <p>${link.description}</p>
  <span class="community-action">${url ? "Gabung →" : "Segera hadir"}</span>`;

    return url
      ? html`<a class="community-card" href="${url}" target="_blank" rel="noopener noreferrer">${content}</a>`
      : html`<div class="community-card">${content}</div>`;
  });

  return html`<section class="section" id="komunitas">
  <div class="section-head">
    <h2>Komunitas, <em>ngobrol bareng owner.</em></h2>
  </div>
  <div class="community-grid">${cards}</div>
</section>`;
}
