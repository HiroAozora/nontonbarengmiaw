import { NextResponse } from "next/server";
import axios from "axios";
import * as cheerio from "cheerio";

const USER_AGENT =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const episodeUrl = searchParams.get("url");

  if (!episodeUrl)
    return NextResponse.json({ error: "URL mana?" }, { status: 400 });

  try {
    const response = await axios.get(episodeUrl, {
      headers: { "User-Agent": USER_AGENT },
      validateStatus: () => true,
    });

    // Cek Domain Aktif lagi
    const finalUrl = response.request.res.responseUrl || episodeUrl;
    const activeDomain = new URL(finalUrl).origin;

    const $ = cheerio.load(response.data);
    const pageTitle = $("title").text().trim();
    const qualities = [];

    // --- CARI SUMBER VIDEO ---

    // 1. IFRAME (Prioritas Utama)
    $("iframe").each((i, el) => {
      let src = $(el).attr("src");
      if (src) {
        // Fix Protocol (//example.com -> https://example.com)
        if (src.startsWith("//")) src = "https:" + src;
        // Fix Relative (/video/123 -> https://domain.com/video/123)
        if (src.startsWith("/")) src = activeDomain + src;

        // Filter Iklan
        if (
          !src.includes("facebook") &&
          !src.includes("chat") &&
          !src.includes("ads")
        ) {
          qualities.push({
            label: "Stream " + (i + 1),
            type: "iframe",
            url: src,
          });
        }
      }
    });

    // 2. VIDEO TAG
    $("video source").each((i, el) => {
      let src = $(el).attr("src");
      if (src) {
        if (src.startsWith("//")) src = "https:" + src;
        if (src.startsWith("/")) src = activeDomain + src;
        qualities.push({ label: "Direct Video", type: "mp4", url: src });
      }
    });

    // 3. LINK DOWNLOAD/STREAM (MP4)
    $("a").each((i, el) => {
      let href = $(el).attr("href");
      const text = $(el).text().trim();

      if (!href) return;
      if (href.startsWith("//")) href = "https:" + href;
      if (href.startsWith("/")) href = activeDomain + href;

      if (
        href.endsWith(".mp4") ||
        href.includes("zippyshare") ||
        href.includes("drive.google") ||
        href.includes("pixel") ||
        href.includes("gofile")
      ) {
        qualities.push({
          label: text || "Server " + (i + 1),
          type: "mp4",
          url: href,
        });
      }
    });

    if (qualities.length === 0) {
      return NextResponse.json(
        { error: "Video tidak ditemukan di halaman ini." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      title: pageTitle,
      qualities: qualities,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
