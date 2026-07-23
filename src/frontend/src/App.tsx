import { Layout } from "@/components/Layout";
import {
  RequireAdmin,
  RequireApprovedMember,
  RequireAuth,
} from "@/components/RouteGuards";
import Admin from "@/pages/Admin";
import Attente from "@/pages/Attente";
import Conversation from "@/pages/Conversation";
import Home from "@/pages/Home";
import Inscription from "@/pages/Inscription";
import Messages from "@/pages/Messages";
import Profil from "@/pages/Profil";
import Recherche from "@/pages/Recherche";
import TableauDeBord from "@/pages/TableauDeBord";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

/* ------------------------------------------------------------------ */
/* Route racine — Layout global (header sticky + bottom nav + footer) */
/* ------------------------------------------------------------------ */

const rootRoute = createRootRoute({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});

/* ------------------------------------------------------------------ */
/* Routes publiques                                                     */
/* ------------------------------------------------------------------ */

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Home,
});

const inscriptionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/inscription",
  component: Inscription,
});

const profilRoute = createRoute({
  getParentRoute: () => rootRoute,
  // Profil public — accessible sans authentification.
  // L'identifiant $id est l'identifiant public opaque du membre.
  path: "/profil/$id",
  component: Profil,
});

/* ------------------------------------------------------------------ */
/* Routes accessibles sans authentification forcée                     */
/*                                                                      */
/* Les pages Messages, Recherche et Conversation gèrent elles-mêmes     */
/* l'état non-connecté en affichant une invitation à se connecter      */
/* (composant SignInPrompt) au lieu de lancer des appels backend       */
/* qui échoueraient. Aucun `beforeLoad` ici : appeler useAuth() dans   */
/* beforeLoad lèverait l'erreur React #321 (hooks hors rendu).        */
/* ------------------------------------------------------------------ */

const rechercheRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recherche",
  component: Recherche,
});

const messagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages",
  component: Messages,
});

const conversationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages/$id",
  component: Conversation,
});

/* ------------------------------------------------------------------ */
/* Routes protégées — guards rendus côté composant                     */
/*                                                                      */
/* Les guards sont des composants React (RequireAuth, etc.) qui        */
/* enveloppent le contenu de la page. L'authentification est lue       */
/* pendant le rendu, ce qui respecte les Rules of Hooks (cf. erreur    */
/* React #321). Aucun `beforeLoad` n'appelle de hook React.            */
/* ------------------------------------------------------------------ */

const attenteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/attente",
  component: () => (
    <RequireAuth
      promptTitle="Connexion requise"
      promptDescription="Connectez-vous avec Internet Identity pour suivre la validation de votre compte."
      ocid="guard.attente"
    >
      <Attente />
    </RequireAuth>
  ),
});

const tableauDeBordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/tableau-de-bord",
  component: () => (
    <RequireAuth ocid="guard.dashboard">
      <RequireApprovedMember>
        <TableauDeBord />
      </RequireApprovedMember>
    </RequireAuth>
  ),
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: () => (
    <RequireAuth ocid="guard.admin_auth">
      <RequireAdmin>
        <Admin />
      </RequireAdmin>
    </RequireAuth>
  ),
});

/* ------------------------------------------------------------------ */
/* Arbre des routes + router                                            */
/* ------------------------------------------------------------------ */

const routeTree = rootRoute.addChildren([
  homeRoute,
  inscriptionRoute,
  attenteRoute,
  tableauDeBordRoute,
  profilRoute,
  rechercheRoute,
  messagesRoute,
  conversationRoute,
  adminRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
