# Signal Bleu — Design System

## Overview
Réseau privé pour conducteurs. Mobile-first, palette bleu océan + teal sobre, mode sombre par défaut. Deux zones clés : tableau de bord membre validé (QR code focal) et profil public accessible sans connexion.

## Palette (OKLCH)
| Token | Dark | Light |
|-------|------|-------|
| background | 0.145 0.014 260 | 0.98 0.004 260 |
| foreground | 0.95 0.01 260 | 0.18 0.014 260 |
| card | 0.18 0.014 260 | 1 0 0 |
| primary | 0.42 0.14 240 (bleu océan) | 0.42 0.14 240 |
| accent | 0.6 0.15 170 (teal) | 0.6 0.15 170 |
| muted | 0.20 0.012 260 | 0.95 0.006 260 |
| destructive | 0.55 0.20 25 | 0.55 0.20 25 |
| border | 0.25 0.012 260 | 0.90 0.006 260 |
| success | 0.65 0.15 145 (vert validé) | 0.65 0.15 145 |
| warning | 0.75 0.15 65 (ambre urgence) | 0.75 0.15 65 |
| surface-elevated | 0.22 0.014 260 | — |

## Gradients
- gradient-primary : bleu océan → bleu nuit (135deg)
- gradient-accent : teal → ambre urgence (135deg)

## Typography
- Display: Space Grotesk (titres)
- Body: Satoshi (texte courant)
- Mono: Geist Mono (plaques d'immatriculation)

## Structural Zones
| Zone | Usage |
|------|-------|
| Header | Logo + nav + statut connexion |
| Main | Contenu page active |
| Bottom nav | Accueil, Recherche, Messages, Tableau de bord, Admin |
| Card | Conteneurs d'info membre, conversations |
| Profile card | Récapitulatif profil (border 1px, radius 1rem) |
| QR surface | QR code centré (radius 1.5rem, padding 2rem, shadow elevated) |
| Badge urgence | Pill gradient accent, opt-in téléphone visible |
| Action bar | Boutons primaires (valider, contacter, partager, envoyer) |

## Tableau de bord membre (zone nouvelle)
- Page /tableau-de-bord protégée par requireApprovedMember
- QR code du profil public centré sur .qr-surface, téléchargeable
- Récapitulatif profil : statut validé (success), plaque (mono), marque/modèle
- Bouton « Partager mon lien public » copie l'URL publique
- Toggle visibilité téléphone d'urgence (opt-in)
- Badge urgence .badge-urgence quand opt-in activé

## Profil public (zone nouvelle)
- Page publique /profil/:id accessible sans authentification
- Affiche nom, plaque, marque et modèle du véhicule
- Téléphone affiché uniquement si opt-in urgence activé
- Bouton « Envoyer un message » vers messagerie
- Aucune statistique de vues, aucune personnalisation visuelle du QR

## Spacing & Radius
- Radius: 0.375rem (6px) — compact ; 1rem (profile-card) ; 1.5rem (qr-surface)
- Shadows: subtle (0 1px 2px), elevated (0 4px 12px)

## Motion
- fade-in: 200ms ease-out
- slide-up: 300ms ease-out (threads de messages)
- pulse-soft: 2s ease-in-out infinite (statut urgence / opt-in actif)

## Mobile-first
- Bottom nav fixe, 5 entrées max (Tableau de bord ajoutée)
- Boutons d'action pleine largeur sur mobile
- Plaques en Geist Mono pour lisibilité
- QR code focal centré, surface élevée contrastée
