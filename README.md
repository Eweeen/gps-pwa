# GPS Eighters

Application de navigation web construite avec Next.js. Elle permet de rechercher une destination, afficher l’itinéraire sur une carte et lancer une navigation guidée.

## Stack principale

- TypeScript
- React / Next.js App Router
- MapLibre GL pour la carte
- Tailwind CSS pour le style
- GraphHopper pour la géocodification et le calcul d’itinéraire

## Fonctionnalités

- recherche d’adresses et de lieux
- affichage de la carte et de la position utilisateur
- aperçu d’une destination avant navigation
- calcul d’itinéraire et suivi de navigation
- gestion des lieux récents en local

## Démarrage

```bash
pnpm install
pnpm dev
```

Puis ouvrir [http://localhost:3000](http://localhost:3000).

## Configuration

Le projet a besoin d’une clé API GraphHopper dans les variables d’environnement, par exemple `GRAPHHOPPER_API_KEY`.
