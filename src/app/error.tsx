"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto pt-20 text-center">
      <div className="bg-red-50 border border-red-200 rounded-xl p-8">
        <div className="text-4xl mb-4">⚠️</div>
        <h2 className="text-xl font-bold text-red-700 mb-2">Algo salió mal</h2>
        <p className="text-red-600 text-sm mb-6">
          {error.message || "Ocurrió un error inesperado. Por favor intentá de nuevo."}
        </p>
        <button
          onClick={reset}
          className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}
