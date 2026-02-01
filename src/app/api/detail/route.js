import { NextResponse } from "next/server";
import puppeteer from "puppeteer";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const dramaUrl = searchParams.get("url");

  if (!dramaUrl)
    return NextResponse.json({ error: "URL mana?" }, { status: 400 });

  let browser = null;

  try {
    // 1. Setup Browser yang Ringan & Cepat
    browser = await puppeteer.launch({
      headless: "new",
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage", // Hemat memori
        "--disable-accelerated-2d-canvas",
        "--no-first-run",
        "--no-zygote",
        "--single-process",
        "--disable-gpu",
      ],
    });

    const page = await browser.newPage();

    // Block gambar/css/font biar loading super ngebut (Hemat Kuota & Waktu)
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      if (
        ["image", "stylesheet", "font", "media"].includes(req.resourceType())
      ) {
        req.abort();
      } else {
        req.continue();
      }
    });

    // User Agent Android biar dikira HP (Halaman WAP lebih ringan)
    await page.setUserAgent(
      "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    );

    console.log(`🚀 Puppeteer: Masuk ke ${dramaUrl}...`);

    // 2. Buka Halaman (Timeout 60 detik biar gak gampang error)
    try {
      await page.goto(dramaUrl, {
        waitUntil: "domcontentloaded", // Gak perlu nunggu loading 100% selesai, asal HTML muncul cukup
        timeout: 60000,
      });
    } catch (e) {
      console.log(
        "⚠️ Warning: Timeout loading halaman, tapi kita coba scrape aja yang ada.",
      );
    }

    // 3. EKSKUSI SCRAPING LANGSUNG DI DALAM BROWSER
    // Ini kuncinya! Kita suruh Chrome yang nyari link, bukan Cheerio.
    const result = await page.evaluate(() => {
      // --- KODE INI JALAN DI DALAM BROWSER TARGET ---

      // Ambil Data Utama
      const title =
        document.querySelector("h1")?.innerText ||
        document.querySelector(".judul")?.innerText ||
        document.title;
      // Cari poster (gambar pertama yg relevan)
      const posterEl =
        document.querySelector(".post img") ||
        document.querySelector(".entry img") ||
        document.querySelector("img");
      const poster = posterEl ? posterEl.src : null;

      // Cari Sinopsis
      let synopsis = "Sinopsis tidak tersedia";
      const paragraphs = document.querySelectorAll("p, .deskripsi, .sinopsis");
      for (let p of paragraphs) {
        if (p.innerText.length > 50 && !p.innerText.includes("Copyright")) {
          synopsis = p.innerText;
          break;
        }
      }

      // Cari Episode (Logic Cerdas)
      const episodes = [];
      const links = document.querySelectorAll("a");

      links.forEach((a) => {
        const text = a.innerText.trim();
        const href = a.href;
        const lowerHref = href.toLowerCase();

        // Filter Sampah
        if (
          !href ||
          lowerHref.includes("whatsapp") ||
          lowerHref.includes("facebook") ||
          lowerHref.includes("twitter") ||
          lowerHref.includes("share") ||
          lowerHref.includes("?year=") ||
          lowerHref.includes("/genre/") ||
          href === "#" ||
          href === window.location.href // Link ke diri sendiri
        )
          return;

        // Deteksi Link Nonton
        const isVideo =
          (lowerHref.includes("episode") ||
            lowerHref.includes("eps") ||
            lowerHref.includes("nonton") ||
            lowerHref.includes("play") ||
            // Cek Teks Tombol
            text.toLowerCase().includes("tonton") ||
            /^\d+$/.test(text)) && // Isinya angka doang
          !lowerHref.endsWith(".jpg");

        if (isVideo) {
          let name = text;
          // Perbaiki Nama Episode
          if (text.toLowerCase().includes("tonton") || text === "") {
            // Ambil angka dari URL
            const match =
              lowerHref.match(/episode[-_ ]?(\d+)/) ||
              lowerHref.match(/eps[-_ ]?(\d+)/);
            if (match) {
              name = `Episode ${match[1]}`;
            } else {
              // Ambil angka terakhir
              const nums = lowerHref.match(/(\d+)/g);
              name = nums ? `Episode ${nums[nums.length - 1]}` : "Full Movie";
            }
          } else if (/^\d+$/.test(text)) {
            name = `Episode ${text}`;
          }

          episodes.push({
            title: name,
            url: href,
            date: "Tersedia",
          });
        }
      });

      return {
        title,
        poster,
        synopsis,
        episodes,
      };
    });

    await browser.close();

    // --- 4. BERSIH-BERSIH DATA DI SERVER ---
    if (result) {
      // Hapus duplikat
      const uniqueEpisodes = result.episodes.filter(
        (v, i, a) => a.findIndex((t) => t.url === v.url) === i,
      );

      // Sortir Episode 1, 2, 3...
      uniqueEpisodes.sort((a, b) => {
        const numA = parseInt(a.title.replace(/\D/g, "")) || 0;
        const numB = parseInt(b.title.replace(/\D/g, "")) || 0;
        return numA - numB;
      });

      // Hapus "Episode" palsu yang linknya balik ke halaman detail (penyebab 404)
      // Kita bandingkan URL episode dengan URL drama yang sedang dibuka
      // Karena domain mungkin beda (redirect), kita cek path-nya aja
      const cleanEpisodes = uniqueEpisodes.filter((ep) => {
        // Kalau link episode SAMA PERSIS dengan link drama -> Itu tombol jebakan
        return (
          ep.url !== dramaUrl && !ep.url.includes(new URL(dramaUrl).pathname)
        );
      });

      result.episodes =
        cleanEpisodes.length > 0 ? cleanEpisodes : uniqueEpisodes;
      result.title = result.title
        .replace("Sub Indo", "")
        .replace("Nonton", "")
        .trim();

      console.log(
        `✅ Sukses Scrape: ${result.episodes.length} episode ditemukan.`,
      );

      return NextResponse.json({
        success: true,
        data: result,
      });
    }

    return NextResponse.json(
      { error: "Gagal mengambil data dari browser" },
      { status: 500 },
    );
  } catch (error) {
    if (browser) await browser.close();
    console.error("Puppeteer Critical Error:", error);
    return NextResponse.json(
      { error: "Server Error", details: error.message },
      { status: 500 },
    );
  }
}
