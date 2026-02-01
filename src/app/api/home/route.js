import { NextResponse } from "next/server";
import axios from "axios";
import * as cheerio from "cheerio";

const BASE_URL = "https://drakorkita.mobi";
const USER_AGENT =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

export async function GET() {
  console.log("🚀 MEMULAI MISI SCRAPING WAP...");

  try {
    // 1. Tembak Induk & Ikuti Redirect
    const response = await axios.get(BASE_URL, {
      headers: { "User-Agent": USER_AGENT },
      maxRedirects: 5,
      validateStatus: () => true,
    });

    const finalUrl = response.request.res.responseUrl || BASE_URL;
    const activeDomain = new URL(finalUrl).origin;
    console.log(`🎯 Mendarat di: ${activeDomain}`);

    const $ = cheerio.load(response.data);
    const latest = [];

    // --- STRATEGI 1: SELECTOR UMUM ---
    // Coba cari wadah yang umum dipakai
    const containers = $(
      ".post, .article, .entry, .item, .kiri, .list, .drama-list, .content, #content div",
    );

    if (containers.length > 0) {
      containers.each((i, el) => {
        extractData($, el, activeDomain, latest);
      });
    }

    // --- STRATEGI 2: VACUUM CLEANER (Desperate Mode) ---
    // Kalau strategi 1 gagal (array kosong), kita cari SEMUA link yang punya gambar
    if (latest.length === 0) {
      console.log("⚠️ Strategi 1 Gagal. Mengaktifkan VACUUM MODE...");
      $("a").each((i, el) => {
        // Cek apakah di dalam link ini ada gambar? atau link ini punya class tertentu?
        const hasImg = $(el).find("img").length > 0;
        const href = $(el).attr("href");

        // Filter link sampah (navigasi, login, dll)
        if (
          href &&
          !href.includes("?params=") &&
          !href.includes("login") &&
          !href.includes("category")
        ) {
          // Kalau ada gambar, kemungkinan besar ini poster film
          if (hasImg) {
            extractData($, $(el).parent(), activeDomain, latest); // Kirim bapaknya
          }
          // Kalau gak ada gambar tapi linknya mengandung kata 'drama' atau 'nonton'
          else if (href.includes("/drama/") || href.includes("nonton")) {
            // Coba ambil textnya doang sebagai judul, gambarnya dummy
            const title = $(el).text().trim();
            if (title.length > 5) {
              latest.push({
                title: title,
                poster: "https://via.placeholder.com/300x450?text=No+Image",
                url: href.startsWith("/") ? activeDomain + href : href,
                episode: "?",
              });
            }
          }
        }
      });
    }

    // Bersihkan Duplikat
    const uniqueLatest = latest.filter(
      (v, i, a) => a.findIndex((t) => t.url === v.url) === i,
    );

    console.log(`✅ HASIL AKHIR: Ditemukan ${uniqueLatest.length} film.`);

    // --- DEBUGGING: KALAU MASIH 0, PRINT HTML ---
    if (uniqueLatest.length === 0) {
      console.log(
        "\n❌ ZONK TOTAL! INI STRUKTUR HTML-NYA (Copy kode di bawah ini):",
      );
      console.log("---------------------------------------------------");
      console.log($("body").html().substring(0, 1500)); // Print 1500 karakter pertama body
      console.log("---------------------------------------------------\n");
    }

    return NextResponse.json({
      success: true,
      active_domain: activeDomain,
      data: uniqueLatest,
    });
  } catch (error) {
    console.error("Home Error:", error.message);
    return NextResponse.json(
      { error: "Gagal memuat home", details: error.message },
      { status: 500 },
    );
  }
}

// Fungsi Ekstraksi biar rapi
function extractData($, el, domain, array) {
  const linkEl = $(el).find("a").first().length
    ? $(el).find("a").first()
    : $(el).filter("a");
  const imgEl = $(el).find("img").first();

  let title = linkEl.attr("title") || imgEl.attr("alt") || linkEl.text().trim();
  let link = linkEl.attr("href");
  let poster = imgEl.attr("src");
  let episode =
    $(el)
      .text()
      .match(/Eps\s?(\d+)/i)?.[0] || "Baru";

  if (link && title) {
    if (link.startsWith("/")) link = domain + link;
    if (poster && poster.startsWith("/")) poster = domain + poster;

    // Bersihkan Judul dari sampah umum WAP
    title = title.replace(/\n/g, "").replace(/\t/g, "").trim();

    if (title.length > 2 && !link.includes("javascript")) {
      array.push({
        title,
        poster: poster || "https://via.placeholder.com/300x450?text=No+Image",
        url: link,
        episode,
      });
    }
  }
}
