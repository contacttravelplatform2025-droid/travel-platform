"use client";
import { useEffect, useState } from "react";

export default function ActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:3000/api/activities")
      .then((res) => res.json())
      .then((data) => {
        setActivities(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-white p-6">Chargement des activités...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold mb-6">🌍 Activités disponibles</h1>

      {activities.length === 0 ? (
        <p className="text-gray-400">Aucune activité pour le moment.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activities.map((act) => (
            <div
              key={act.id}
              className="bg-gray-800 rounded-lg shadow hover:shadow-xl transition p-4 flex flex-col"
            >
              {/* Image placeholder */}
              <div className="h-40 bg-gray-700 rounded mb-4 flex items-center justify-center">
                <span className="text-gray-400">📸 Image</span>
              </div>

              <h2 className="text-xl font-semibold mb-2">{act.title_fr}</h2>
              <p className="text-gray-400 text-sm mb-2">{act.location}</p>
              <p className="text-gray-300 flex-grow">{act.description_fr}</p>

              <div className="mt-4 flex justify-between items-center">
                <span className="text-green-400 font-bold">{act.price} €</span>
                <button
                  className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
                  onClick={() => alert(Réserver ${act.title_fr})}
                >
                  Réserver
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}