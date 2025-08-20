"use client";
import { useEffect, useState } from "react";

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(null);

  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  // Récupérer les réservations
  useEffect(() => {
    if (!token) return;

    fetch("http://localhost:3000/api/bookings", {
      headers: { Authorization: Bearer ${token} },
    })
      .then((res) => res.json())
      .then((data) => {
        setBookings(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  // Démarrer un paiement Stripe
  const handlePay = async (bookingId) => {
    setPaying(bookingId);
    try {
      const res = await fetch("http://localhost:3000/api/pay/create-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: Bearer ${token},
        },
        body: JSON.stringify({ bookingId }),
      });

      const data = await res.json();
      if (data.clientSecret) {
        // Redirection Stripe Checkout
        window.location.href = https://checkout.stripe.com/pay/${data.clientSecret};
      } else {
        alert("Erreur Stripe: " + (data.message || "Impossible de créer le paiement"));
      }
    } catch (err) {
      console.error(err);
      alert("Erreur de paiement");
    }
    setPaying(null);
  };

  if (!token)
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <p className="text-gray-300">❌ Vous devez être connecté.</p>
      </div>
    );

  if (loading)
    return (
      <div className="text-white p-6">Chargement de vos réservations...</div>
    );

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold mb-6">📅 Mes Réservations</h1>

      {bookings.length === 0 ? (
        <p className="text-gray-400">Vous n’avez pas encore de réservations.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-gray-800 rounded-lg shadow hover:shadow-xl transition p-4 flex flex-col"
            >
              <h2 className="text-xl font-semibold mb-2">🎯 Activité #{b.activityId}</h2>
              <p className="text-gray-400 text-sm mb-2">
                Date : {new Date(b.createdAt).toLocaleString()}
              </p>
              <p className="text-gray-300 mb-2">Prix : {b.price} €</p>

              <span
                className={`px-3 py-1 rounded text-sm font-bold mb-3 w-fit ${
                  b.status === "paid"
                    ? "bg-green-600 text-white"
                    : "bg-yellow-500 text-black"
                }`}
              >
                {b.status === "paid" ? "✅ Payé" : "⏳ En attente"}
              </span>

              {b.status !== "paid" && (
                <button
                  onClick={() => handlePay(b.id)}
                  disabled={paying === b.id}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition disabled:bg-gray-600"
                >
                  {paying === b.id ? "Paiement en cours..." : "💳 Payer maintenant"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}