"use client";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-blue-100 to-blue-300 text-gray-800">
      <h1 className="text-4xl font-extrabold mb-6">🌍 Travel Platform</h1>
      <p className="text-lg mb-8 text-center max-w-md">
        Bienvenue sur la plateforme de réservation.  
        Connectez-vous ou inscrivez-vous pour accéder aux expériences uniques.
      </p>

      <div className="flex space-x-4">
        <Link
          href="/login"
          className="px-6 py-3 bg-blue-600 text-white rounded shadow hover:bg-blue-700"
        >
          Connexion
        </Link>
        <Link
          href="/register"
          className="px-6 py-3 bg-green-600 text-white rounded shadow hover:bg-green-700"
        >
          Inscription
        </Link>
      </div>
    </div>
  );
}
