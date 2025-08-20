# Travel Platform — One ZIP (Demo-ready)

## Lancer en local
1) Installe Node 18+
2) Ouvre un terminal dans le dossier et exécute :
   npm install
   cp .env.example .env   # puis ajuste les clés Stripe si tu veux tester les paiements
   npm start

Le site sera sur: http://localhost:3000

Comptes de démo :
- Hôte: host@demo.local / Host1234.
- Voyageur: traveler@demo.local / Traveler1234.
- Prestataire: provider@demo.local / Provider1234.
- Admin: admin@demo.local / Admin1234.

## Stripe (optionnel mais nécessaire pour les paiements)
- Mets STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET dans `.env`.
- Depuis l'espace Hôte, clique « Activer les paiements » pour créer le compte Connect Express.

## Données
- Stockées dans `db.json` (simple JSON).
- À migrer plus tard vers Postgres/Prisma si besoin.

## Déploiement Railway
- Crée un nouveau projet → Deploy from GitHub ou depuis ce ZIP.
- Ajoute les variables d'env (.env) dans Railway.
