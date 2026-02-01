"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

function WatchContent() {
  const searchParams = useSearchParams();
  const dramaUrl = searchParams.get("url");

  const [qualities, setQualities] = useState([]);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [title, setTitle] = useState(""); // State buat Judul
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dramaUrl) return;

    const fetchVideo = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(
          `/api/watch?url=${encodeURIComponent(dramaUrl)}`,
        );
        const json = await res.json();

        if (json.success && json.qualities.length > 0) {
          setQualities(json.qualities);
          setCurrentVideo(json.qualities[0]);
          setTitle(json.title || "Tidak ada judul"); // Simpan Judul
        } else {
          setError(json.error || "Gagal memuat video");
        }
      } catch (err) {
        setError("Terjadi kesalahan jaringan");
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();
  }, [dramaUrl]);

  const changeQuality = (video) => {
    if (video.url === currentVideo.url) return;

    const videoEl = document.querySelector("video");
    const currentTime = videoEl ? videoEl.currentTime : 0;

    setCurrentVideo(video);

    if (video.type === "mp4") {
      setTimeout(() => {
        const newVideoEl = document.querySelector("video");
        if (newVideoEl) {
          newVideoEl.currentTime = currentTime;
          newVideoEl.play();
        }
      }, 100);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin h-10 w-10 border-4 border-red-600 border-t-transparent rounded-full"></div>
        <p>🎥 Menyiapkan Bioskop...</p>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center gap-4">
        <h2 className="text-xl text-red-500 font-bold">⚠️ {error}</h2>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-gray-800 rounded"
        >
          Coba Refresh
        </button>
        <button
          onClick={() => window.history.back()}
          className="underline text-gray-400"
        >
          Kembali
        </button>
      </div>
    );

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4">
      {/* HEADER JUDUL (BARU) */}
      <div className="w-full max-w-5xl mb-4 flex justify-between items-end">
        <div>
          <h1 className="text-white text-xl md:text-2xl font-bold leading-tight">
            {title.split(" Episode")[0]} {/* Judul Drama */}
          </h1>
          <p className="text-red-500 font-medium text-lg">
            {title.includes("Episode")
              ? `Episode ${title.split("Episode")[1]}`
              : "Movie"}{" "}
            {/* Episode */}
          </p>
        </div>
        <div className="hidden md:block">
          <span className="px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-400 border border-gray-700">
            Miaw Cinema 🐱
          </span>
        </div>
      </div>

      {/* PLAYER CONTAINER */}
      <div className="w-full max-w-5xl aspect-video bg-black rounded-xl overflow-hidden border border-gray-800 shadow-[0_0_50px_rgba(220,38,38,0.15)] relative group">
        {currentVideo?.type === "mp4" ? (
          <video
            key={currentVideo.url}
            controls
            autoPlay
            className="w-full h-full"
            src={currentVideo.url}
            poster="https://media.giphy.com/media/LpW8KyC0hYbD8d40E9/giphy.gif"
          >
            Browser tidak support video.
          </video>
        ) : (
          <iframe
            src={currentVideo?.url}
            className="w-full h-full"
            frameBorder="0"
            allowFullScreen
            allow="autoplay; encrypted-media"
          ></iframe>
        )}
      </div>

      {/* KONTROL BAWAH */}
      <div className="w-full max-w-5xl mt-6 bg-[#111] p-5 rounded-xl border border-gray-800">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex flex-wrap gap-2 justify-center md:justify-start items-center">
            <span className="text-gray-500 text-xs font-bold uppercase tracking-widest mr-3">
              Server / Kualitas:
            </span>
            {qualities.map((q, idx) => (
              <button
                key={idx}
                onClick={() => changeQuality(q)}
                className={`px-4 py-2 rounded-md text-sm font-bold transition-all duration-200 border
                            ${
                              currentVideo?.url === q.url
                                ? "bg-red-600 border-red-500 text-white shadow-lg transform scale-105"
                                : "bg-gray-900 border-gray-700 text-gray-400 hover:bg-gray-800 hover:text-white hover:border-gray-500"
                            }
                        `}
              >
                {q.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => window.history.back()}
            className="text-gray-400 hover:text-white text-sm transition flex items-center gap-2 hover:underline"
          >
            <span>↩</span> Kembali ke Daftar Episode
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <WatchContent />
    </Suspense>
  );
}
