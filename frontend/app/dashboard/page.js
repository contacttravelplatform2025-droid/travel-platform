"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    // Récupère infos utilisateur
    fetch("http://localhost:3000/api/auth/me", {
      headers: { Authorization: Bearer ${token} },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);

          // Si admin → récupérer stats
          if (data.user.role === "admin") {
            fetch("http://localhost:3000/api/admin/stats", {
              headers: { Authorization: Bearer ${token} },
            })
              .then((res) => res.json())
              .then((s) => setStats(s));
          }
        } else {
          router.push("/login");
        }
      })
      .catch(() => router.push("/login"));
  }, [router]);

  if (!user) return <div className="text-white p-6">Chargement...</div>;

  // ---------- Tableau de bord par rôle ----------
  const renderDashboard = () => {
    switch (user.role) {
      case "traveler":
        return (
          <div>
            <h2 className="text-xl font-semibold mb-4">Bienvenue Voyageur ✈</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-gray-800 rounded shadow">
                <h3 className="font-bold text-green-400">Activités disponibles</h3>
                <p className="text-gray-300">Explorez et réservez des activités.</p>
              </div>
              <div className="p-6 bg-gray-800 rounded shadow">
                <h3 className="font-bold text-blue-400">Mes réservations</h3>
                <p className="text-gray-300">Liste de vos activités réservées.</p>
              </div>
            </div>
          </div>
        );

      case "host":
        return (
          <div>
            <h2 className="text-xl font-semibold mb-4">Espace Hôte 🏡</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-gray-800 rounded shadow">
                <h3 className="font-bold text-yellow-400">Mes activités</h3>
                <p className="text-gray-300">Ajoutez / gérez vos activités.</p>
              </div>
              <div className="p-6 bg-gray-800 rounded shadow">
                <h3 className="font-bold text-blue-400">Réservations</h3>
                <p className="text-gray-300">Suivi des réservations reçues.</p>
              </div>
              <div className="p-6 bg-gray-800 rounded shadow">
                <h3 className="font-bold text-green-400">Paiements</h3>
                <p className="text-gray-300">Connectez Stripe pour recevoir vos paiements.</p>
              </div>
            </div>
          </div>
        );

      case "provider":
        return (
          <div>
            <h2 className="text-xl font-semibold mb-4">Espace Prestataire ⚙</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-gray-800 rounded shadow">
                <h3 className="font-bold text-blue-400">Mes réservations</h3>
                <p className="text-gray-300">Consultez vos missions planifiées.</p>
              </div>
              <div className="p-6 bg-gray-800 rounded shadow">
                <h3 className="font-bold text-green-400">Tableau de bord</h3>
                <p className="text-gray-300">Suivi de vos activités prestées.</p>
              </div>
            </div>
          </div>
        );

      case "admin":
        return (
          <div>
            <h2 className="text-xl font-semibold mb-4">Tableau Admin 🔑</h2>
            {stats ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="p-6 bg-gray-800 rounded shadow">
                  <h3 className="font-bold text-purple-400">Utilisateurs</h3>
                  <p className="text-gray-300 text-2xl">{stats.users}</p>
                </div>
                <div className="p-6 bg-gray-800 rounded shadow">
                  <h3 className="font-bold text-yellow-400">Activités</h3>
                  <p className="text-gray-300 text-2xl">{stats.activities}</p>
                </div>
                <div className="p-6 bg-gray-800 rounded shadow">
                  <h3 className="font-bold text-blue-400">Réservations</h3>
                  <p className="text-gray-300 text-2xl">{stats.bookings}</p>
                </div>
                <div className="p-6 bg-gray-800 rounded shadow">
                  <h3 className="font-bold text-green-400">Revenus (€)</h3>
                  <p className="text-gray-300 text-2xl">{stats.revenue}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-400">Chargement des stats...</p>
            )}
          </div>
        );

      default:
        return <p className="text-gray-400">Aucun rôle attribué.</p>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold mb-6">Tableau de bord</h1>
      {renderDashboard()}
    </div>
  );
}