"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function DetailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const url = searchParams.get("url");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!url) return;
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/detail?url=${encodeURIComponent(url)}`);
        const json = await res.json();
        if (json.success) setData(json.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [url]);

  if (loading)
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        Loading Detail...
      </div>
    );
  if (!data)
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        Gagal memuat data
      </div>
    );

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      {/* BACKDROP HEADER */}
      <div className="relative w-full h-[50vh] md:h-[60vh]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-50"
          style={{ backgroundImage: `url(${data.poster})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/80 to-transparent" />

        <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 flex flex-col md:flex-row gap-8 items-end">
          {/* POSTER KECIL */}
          <img
            src={data.poster}
            className="w-32 md:w-52 rounded-lg shadow-2xl border border-gray-700 hidden md:block"
          />

          <div className="flex-1">
            <h1 className="text-3xl md:text-5xl font-extrabold mb-4">
              {data.title}
            </h1>
            <p className="text-gray-300 text-sm md:text-base line-clamp-3 max-w-2xl mb-6">
              {data.synopsis}
            </p>

            {/* TOMBOL NONTON EPS 1 */}
            {data.episodes.length > 0 && (
              <button
                onClick={() =>
                  router.push(
                    `/watch?url=${encodeURIComponent(data.episodes[0].url)}`,
                  )
                }
                className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-md font-bold transition flex items-center gap-2"
              >
                ▶ Mulai Nonton
              </button>
            )}
          </div>
        </div>
      </div>

      {/* LIST EPISODE */}
      <div className="p-6 md:p-12 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 border-b border-gray-700 pb-2">
          Daftar Episode
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {data.episodes.map((ep, idx) => (
            <button
              key={idx}
              onClick={() =>
                router.push(`/watch?url=${encodeURIComponent(ep.url)}`)
              }
              className="bg-gray-800 hover:bg-gray-700 p-4 rounded-lg text-left group transition border border-transparent hover:border-gray-600"
            >
              <span className="block text-gray-400 text-xs mb-1">
                Episode {ep.episode}
              </span>
              <span className="font-semibold text-white group-hover:text-red-400">
                Tonton Sekarang
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DetailPage() {
  return (
    <Suspense>
      <DetailContent />
    </Suspense>
  );
}
