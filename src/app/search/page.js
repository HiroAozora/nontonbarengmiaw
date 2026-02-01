"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q");
  const router = useRouter();

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search Bar State (biar bisa cari lagi dari sini)
  const [searchInput, setSearchInput] = useState(query || "");

  useEffect(() => {
    if (!query) return;

    const doSearch = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (data.success) {
          setResults(data.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    doSearch();
  }, [query]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchInput)}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#141414] text-white p-4 md:p-8">
      {/* Search Header */}
      <div className="max-w-4xl mx-auto mb-8 flex gap-4">
        <button
          onClick={() => router.push("/")}
          className="text-2xl font-bold text-red-600"
        >
          MIAW
        </button>
        <form onSubmit={handleSearchSubmit} className="flex-1">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-red-500"
            placeholder="Cari drama lain..."
          />
        </form>
      </div>

      {/* Results */}
      <div className="max-w-6xl mx-auto">
        <h2 className="text-xl mb-6 text-gray-400">
          Hasil pencarian:{" "}
          <span className="text-white font-bold">"{query}"</span>
        </h2>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="aspect-[2/3] bg-gray-800 rounded-lg animate-pulse"
              ></div>
            ))}
          </div>
        ) : results.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {results.map((drama, idx) => (
              <div
                key={idx}
                className="group relative cursor-pointer"
                onClick={() =>
                  router.push(`/detail?url=${encodeURIComponent(drama.url)}`)
                }
              >
                <div className="aspect-[2/3] rounded-lg overflow-hidden mb-2 relative">
                  <img
                    src={drama.poster}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                </div>
                <h3 className="text-sm font-medium text-gray-300 group-hover:text-white line-clamp-2">
                  {drama.title}
                </h3>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-gray-500">
            Tidak ditemukan drama dengan judul itu. Coba kata kunci lain.
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SearchContent />
    </Suspense>
  );
}
