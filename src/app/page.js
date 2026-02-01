"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [dramas, setDramas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  // Search State
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchHome() {
      try {
        const res = await fetch("/api/home");

        if (!res.ok) throw new Error(`Server Error: ${res.status}`);

        const json = await res.json();

        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setDramas(json.data);
        } else {
          setError("Data kosong. Server drakorid mungkin berubah tampilan.");
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchHome();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) router.push(`/search?q=${encodeURIComponent(search)}`);
  };

  if (loading)
    return (
      <div className="min-h-screen bg-[#141414] text-white flex flex-col items-center justify-center gap-4">
        <div className="animate-spin h-10 w-10 border-4 border-red-600 border-t-transparent rounded-full"></div>
        <p className="text-gray-400 animate-pulse">
          Sedang mengambil film dari Drakorid...
        </p>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen bg-[#141414] text-white flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-4xl mb-4">😿</h1>
        <h2 className="text-xl font-bold text-red-500 mb-2">
          Gagal Memuat Film
        </h2>
        <p className="text-gray-400 mb-6">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-2 bg-red-600 rounded-full font-bold hover:bg-red-700 transition"
        >
          Coba Refresh
        </button>
      </div>
    );

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      {/* NAVBAR */}
      <nav className="fixed top-0 w-full z-50 bg-gradient-to-b from-black/90 to-transparent p-4 md:px-8 flex justify-between items-center backdrop-blur-sm">
        <h1
          className="text-2xl font-bold text-red-600 tracking-tighter cursor-pointer"
          onClick={() => window.location.reload()}
        >
          NOBAR MIAW
        </h1>

        <form onSubmit={handleSearch} className="relative hidden md:block w-96">
          <input
            type="text"
            placeholder="Cari judul drama..."
            className="w-full bg-black/50 border border-gray-600 rounded-full px-4 py-2 pl-10 focus:border-red-600 focus:outline-none transition"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
        </form>
      </nav>

      {/* HERO SECTION (Banner Gede) */}
      <div className="relative h-[50vh] md:h-[70vh] w-full overflow-hidden">
        {/* Kita ambil drama pertama sebagai banner */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${dramas[0]?.poster})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-black/40 to-black/30" />
        </div>
        <div className="absolute bottom-0 left-0 p-8 md:p-16 w-full md:w-2/3">
          <span className="bg-red-600 text-xs font-bold px-2 py-1 rounded text-white mb-2 inline-block">
            TERBARU
          </span>
          <h1 className="text-4xl md:text-6xl font-bold mb-4 leading-tight drop-shadow-lg">
            {dramas[0]?.title}
          </h1>
          <div className="flex gap-4">
            <button
              onClick={() =>
                router.push(`/detail?url=${encodeURIComponent(dramas[0]?.url)}`)
              }
              className="px-6 py-3 bg-white text-black font-bold rounded flex items-center gap-2 hover:bg-gray-200 transition"
            >
              ▶ Putar Sekarang
            </button>
          </div>
        </div>
      </div>

      {/* MOVIE GRID */}
      <div className="p-4 md:p-8 -mt-20 relative z-10">
        <h2 className="text-xl font-bold mb-6 text-gray-200">
          Sedang Hangat 🔥
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {dramas.map((drama, idx) => (
            <div
              key={idx}
              className="group relative cursor-pointer transition-all duration-300 hover:scale-105 hover:z-20"
              onClick={() =>
                router.push(`/detail?url=${encodeURIComponent(drama.url)}`)
              }
            >
              <div className="aspect-[2/3] rounded-md overflow-hidden relative shadow-lg bg-gray-800">
                <img
                  src={drama.poster}
                  alt={drama.title}
                  className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition"
                  loading="lazy"
                />
                <div className="absolute top-2 right-2 bg-red-600 text-xs font-bold px-2 py-1 rounded shadow-md">
                  {drama.episode}
                </div>
              </div>
              <h3 className="mt-2 text-sm font-medium text-gray-300 group-hover:text-white line-clamp-1">
                {drama.title}
              </h3>
            </div>
          ))}
        </div>
      </div>

      {/* Search Mobile (Kalau di HP) */}
      <div className="md:hidden p-4 pb-20">
        <form onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Cari drama lain..."
            className="w-full bg-gray-800 border-none rounded-lg px-4 py-3 focus:ring-2 focus:ring-red-600 text-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      </div>
    </div>
  );
}
