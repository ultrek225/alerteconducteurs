/* eslint-disable */
// @ts-nocheck
/**
 * Mock backend for visual QA & frontend-only iteration.
 *
 * Activate with `VITE_USE_MOCK=true pnpm dev`.
 * Returns realistic French sample data matching the Signal Bleu domain.
 */
import { MemberStatus, PaymentMethod, PaymentStatus, UserRole } from "@/backend";
import type { backendInterface } from "@/backend";
import { Principal } from "@icp-sdk/core/principal";

const SAMPLE_PRINCIPAL_A = Principal.fromText(
  "2vxsx-fae",
);
const SAMPLE_PRINCIPAL_B = Principal.fromText(
  "aaaaa-aa",
);

const now = BigInt(Date.now());

const sampleMember = {
  status: MemberStatus.approved,
  model: "Clio 5",
  principal: SAMPLE_PRINCIPAL_B,
  name: "Marie Dupont",
  email: "marie.dupont@exemple.fr",
  brand: "Renault",
  phone: "06 12 34 56 78",
  plate: "AB-123-CD",
  phoneVisible: false,
};

/**
 * État mutable du mock pour setPhoneVisibility / getPublicProfile.
 *
 * `phoneVisible` est partagé entre sampleMember et getPublicProfile pour
 * refléter le comportement backend : le téléphone n'est exposé sur le profil
 * public que si le propriétaire a activé l'opt-in urgence.
 */
const mockPhoneVisible = { value: false };

/**
 * Map memberId -> profil public pour getPublicProfile.
 * En production, memberId est un identifiant opaque généré par le backend ;
 * ici on accepte le principal textuel du membre sample.
 */
const PUBLIC_PROFILE_BY_ID: Record<string, typeof sampleMember> = {
  [SAMPLE_PRINCIPAL_B.toText()]: sampleMember,
};

export const mockBackend: backendInterface = {
  __accessControlState: async () => ({}),
  __approvalState: async () => ({}),
  __conversations: async () => ({}),
  __membersByPlate: async () => [],
  __membersByPrincipal: async () => ({}),
  __messagingState: async () => ({}),
  __paymentsState: async () => ({}),
  _initialize_access_control: async () => undefined,
  _internet_identity_sign_in_finish: async () => ({ __kind__: "ok", ok: null }),
  _internet_identity_sign_in_start: async () => new Uint8Array(),
  approveMember: async () => undefined,
  assignCallerUserRole: async () => undefined,
  createCheckoutSession: async () => "https://checkout.stripe.com/mock-session",
  declareCryptoPayment: async () => ({
    id: 1n,
    status: PaymentStatus.pending,
    method: PaymentMethod.crypto,
    createdAt: now,
    userPrincipal: SAMPLE_PRINCIPAL_A.toText(),
  }),
  findMemberByPlate: async (plate: string) => {
    if (!plate) return null;
    return { ...sampleMember, plate };
  },
  getCallerUserRole: async () => UserRole.user,
  getConversationHistory: async (counterpart) => ({
    counterpart,
    messages: [
      {
        id: 1n,
        body: "Bonjour, votre véhicule gêne le passage sur la rue des Lilas.",
        sender: counterpart,
        sentAt: now - 600n * 1000n,
      },
      {
        id: 2n,
        body: "Merci, je descends tout de suite le déplacer.",
        sender: SAMPLE_PRINCIPAL_A,
        sentAt: now - 300n * 1000n,
      },
    ],
  }),
  getCryptoInstructions: async () => ({
    note: "Indiquez votre principal lors du virement pour validation manuelle.",
    network: "Ethereum (ERC-20)",
    walletAddress: "0xSignalBleu0123456789ABCDEF0123456789ABCDEF",
  }),
  getMyMember: async () => sampleMember,
  getMyMemberStatus: async () => MemberStatus.approved,
  /**
   * Renvoie le profil public d'un membre par son identifiant public.
   * Le téléphone n'est exposé que si l'opt-in urgence est activé.
   * Renvoie null si l'identifiant est inconnu.
   */
  getPublicProfile: async (memberId: string) => {
    const member = PUBLIC_PROFILE_BY_ID[memberId];
    if (!member) return null;
    return {
      name: member.name,
      plate: member.plate,
      brand: member.brand,
      model: member.model,
      phone: mockPhoneVisible.value ? member.phone : null,
    };
  },
  getMyPayment: async () => ({
    id: 1n,
    status: PaymentStatus.validated,
    method: PaymentMethod.card,
    createdAt: now - 86_400_000n,
    userPrincipal: SAMPLE_PRINCIPAL_A.toText(),
    validatedAt: now - 86_000_000n,
  }),
  getStripeSessionStatus: async () => ({
    __kind__: "completed",
    completed: { response: "mock-session-completed" },
  }),
  isCallerAdmin: async () => false,
  isStripeConfigured: async () => true,
  listAllMembers: async () => [
    {
      status: MemberStatus.approved,
      principal: SAMPLE_PRINCIPAL_B,
      name: "Marie Dupont",
      createdAt: now - 86_400_000n,
      plate: "AB-123-CD",
    },
    {
      status: MemberStatus.pending,
      principal: Principal.fromText("aaaaa-ab"),
      name: "Paul Martin",
      createdAt: now - 3_600_000n,
      plate: "EF-456-GH",
    },
  ],
  listMyConversations: async () => [
    {
      counterpart: SAMPLE_PRINCIPAL_B,
      messageCount: 2n,
      lastMessage: {
        id: 2n,
        body: "Merci, je descends tout de suite le déplacer.",
        sender: SAMPLE_PRINCIPAL_A,
        sentAt: now - 300n * 1000n,
      },
    },
  ],
  listPendingMembers: async () => [
    {
      status: MemberStatus.pending,
      principal: Principal.fromText("aaaaa-ab"),
      name: "Paul Martin",
      createdAt: now - 3_600_000n,
      plate: "EF-456-GH",
    },
  ],
  listPendingPayments: async () => [
    {
      id: 2n,
      status: PaymentStatus.pending,
      method: PaymentMethod.crypto,
      createdAt: now - 1_800_000n,
      userPrincipal: Principal.fromText("aaaaa-ab").toText(),
    },
  ],
  refusePayment: async () => null,
  registerMember: async () => undefined,
  rejectMember: async () => undefined,
  revokeMember: async () => undefined,
  sendMessage: async (recipient, body) => ({
    id: 3n,
    body,
    sender: SAMPLE_PRINCIPAL_A,
    sentAt: now,
  }),
  setCryptoInstructions: async () => undefined,
  /**
   * Bascule l'opt-in urgence (visibilité du téléphone sur le profil public).
   * Met à jour l'état mutable partagé avec getPublicProfile.
   */
  setPhoneVisibility: async (visible: boolean) => {
    mockPhoneVisible.value = visible;
    sampleMember.phoneVisible = visible;
  },
  setStripeConfiguration: async () => undefined,
  startConversation: async (counterpart) => counterpart,
  transform: async (input) => ({
    status: 200n,
    body: new Uint8Array(),
    headers: [],
  }),
  validatePayment: async () => null,
};
