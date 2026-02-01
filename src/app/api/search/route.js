import { NextResponse } from "next/server";
import axios from "axios";
import * as cheerio from "cheerio";

const BASE_URL = "https://drakorkita.mobi";
const USER_AGENT =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query)
    return NextResponse.json({ error: "Mau cari apa?" }, { status: 400 });

  try {
    // 1. Cek Domain Aktif dulu (Ping sebentar)
    const ping = await axios.get(BASE_URL, {
      headers: { "User-Agent": USER_AGENT },
    });
    const finalUrl = ping.request.res.responseUrl || BASE_URL;
    const activeDomain = new URL(finalUrl).origin;

    // 2. Tembak Search
    // Format umum WAP: domain.com/?s=keyword
    const searchTarget = `${activeDomain}/?s=${encodeURIComponent(query)}`;

    const response = await axios.get(searchTarget, {
      headers: { "User-Agent": USER_AGENT },
    });

    const $ = cheerio.load(response.data);
    const results = [];

    // Gunakan selector yang sama kayak Home
    $(".post, .article, .entry, .item, .kiri").each((i, el) => {
      const linkEl = $(el).find("a").first();
      const imgEl = $(el).find("img");

      let title =
        linkEl.attr("title") || imgEl.attr("alt") || linkEl.text().trim();
      let link = linkEl.attr("href");
      let poster = imgEl.attr("src");

      if (link && title) {
        if (link.startsWith("/")) link = activeDomain + link;
        if (poster && poster.startsWith("/")) poster = activeDomain + poster;

        results.push({
          title: title.replace("Sub Indo", "").trim(),
          poster: poster || "https://via.placeholder.com/300x450?text=Result",
          url: link,
        });
      }
    });

    return NextResponse.json({
      success: true,
      data: results,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
