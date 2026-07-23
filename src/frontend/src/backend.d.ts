import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<HttpHeader>;
}
export interface MemberSummary {
    status: MemberStatus;
    principal: Principal;
    name: string;
    createdAt: bigint;
    plate: string;
}
export interface HttpRequestResult {
    status: bigint;
    body: Uint8Array;
    headers: Array<HttpHeader>;
}
export type Result__1 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: Error_;
};
export interface MemberPublic {
    status: MemberStatus;
    model: string;
    principal: Principal;
    phoneVisible: boolean;
    name: string;
    email: string;
    brand: string;
    phone: string;
    plate: string;
}
export interface Payment {
    id: bigint;
    status: PaymentStatus;
    method: PaymentMethod;
    createdAt: bigint;
    userPrincipal: string;
    validatedAt?: bigint;
}
export type MemberId = Principal;
export type Error_ = {
    __kind__: "FrontendOriginsNotConfigured";
    FrontendOriginsNotConfigured: null;
} | {
    __kind__: "MixedSsoSources";
    MixedSsoSources: {
        otherKeys: Array<string>;
        ssoKeys: Array<string>;
    };
} | {
    __kind__: "Stale";
    Stale: {
        ageNs: bigint;
    };
} | {
    __kind__: "MalformedCandid";
    MalformedCandid: null;
} | {
    __kind__: "AmbiguousAttribute";
    AmbiguousAttribute: {
        field: string;
        sources: Array<string>;
    };
} | {
    __kind__: "NoAttributes";
    NoAttributes: null;
} | {
    __kind__: "UnknownNonce";
    UnknownNonce: null;
} | {
    __kind__: "UntrustedSsoSource";
    UntrustedSsoSource: {
        domain: string;
    };
} | {
    __kind__: "MissingField";
    MissingField: string;
} | {
    __kind__: "FrontendOriginMismatch";
    FrontendOriginMismatch: {
        got: string;
        expected: Array<string>;
    };
};
export interface HttpHeader {
    value: string;
    name: string;
}
export interface ConversationPreview {
    lastMessage?: PublicMessage;
    counterpart: MemberId;
    messageCount: bigint;
}
export interface PublicProfile {
    model: string;
    name: string;
    brand: string;
    phone?: string;
    plate: string;
}
export interface ShoppingItem {
    productName: string;
    currency: string;
    quantity: bigint;
    priceInCents: bigint;
    productDescription: string;
}
export interface Result {
    hasMore: boolean;
    rows: Array<Array<Cell>>;
}
export interface TransformationInput {
    context: Uint8Array;
    response: HttpRequestResult;
}
export interface CryptoInstructions {
    note: string;
    network: string;
    walletAddress: string;
}
export interface ConversationHistory {
    messages: Array<PublicMessage>;
    counterpart: MemberId;
}
export interface Cell {
    value: Value;
    name: string;
}
export type StripeSessionStatus = {
    __kind__: "completed";
    completed: {
        userPrincipal?: string;
        response: string;
    };
} | {
    __kind__: "failed";
    failed: {
        error: string;
    };
};
export interface StripeConfiguration {
    allowedCountries: Array<string>;
    secretKey: string;
}
export type Value = {
    __kind__: "int";
    int: bigint;
} | {
    __kind__: "nat";
    nat: bigint;
} | {
    __kind__: "float";
    float: number;
} | {
    __kind__: "bool";
    bool: boolean;
} | {
    __kind__: "null";
    null: null;
} | {
    __kind__: "text";
    text: string;
};
export interface PublicMessage {
    id: bigint;
    body: string;
    sender: MemberId;
    sentAt: bigint;
}
export type PublicMemberId = string;
export enum MemberStatus {
    revoked = "revoked",
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export enum PaymentMethod {
    card = "card",
    crypto = "crypto"
}
export enum PaymentStatus {
    pending = "pending",
    validated = "validated",
    refused = "refused"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    approveMember(user: Principal): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    /**
     * / Initie une session de paiement Stripe pour le chemin carte. Délègue à
     * / l'extension stripe. L'enregistrement de paiement (method = #card,
     * / status = #pending) est créé à l'ouverture de la session.
     */
    createCheckoutSession(items: Array<ShoppingItem>, successUrl: string, cancelUrl: string): Promise<string>;
    declareCardPayment(): Promise<Payment>;
    declareCryptoPayment(): Promise<Payment>;
    execute(qJson: string): Promise<Result>;
    findMemberByPlate(plate: string): Promise<MemberPublic | null>;
    getCallerUserRole(): Promise<UserRole>;
    getConversationHistory(counterpart: Principal): Promise<ConversationHistory>;
    getCryptoInstructions(): Promise<CryptoInstructions | null>;
    getMyMember(): Promise<MemberPublic | null>;
    getMyMemberStatus(): Promise<MemberStatus | null>;
    getMyPayment(): Promise<Payment | null>;
    getPublicProfile(memberId: PublicMemberId): Promise<PublicProfile | null>;
    /**
     * / Vérifie le statut de la session Stripe (utilisé par les pages succès/échec).
     */
    getStripeSessionStatus(sessionId: string): Promise<StripeSessionStatus>;
    isCallerAdmin(): Promise<boolean>;
    /**
     * / Indique si Stripe a été configuré par un admin.
     */
    isStripeConfigured(): Promise<boolean>;
    listAllMembers(): Promise<Array<MemberSummary>>;
    listAllPayments(): Promise<Array<Payment>>;
    listMyConversations(): Promise<Array<ConversationPreview>>;
    listPendingMembers(): Promise<Array<MemberSummary>>;
    listPendingPayments(): Promise<Array<Payment>>;
    refusePayment(paymentId: bigint): Promise<Payment | null>;
    registerMember(name: string, plate: string, brand: string, model: string, phone: string, email: string): Promise<void>;
    rejectMember(user: Principal): Promise<void>;
    revokeMember(user: Principal): Promise<void>;
    schema(): Promise<string>;
    sendMessage(recipient: Principal, body: string): Promise<PublicMessage>;
    setCryptoInstructions(instructions: CryptoInstructions): Promise<void>;
    setPhoneVisibility(visible: boolean): Promise<void>;
    /**
     * / Admin uniquement : configure Stripe (clé secrète + pays autorisés).
     */
    setStripeConfiguration(config: StripeConfiguration): Promise<void>;
    startConversation(counterpart: Principal): Promise<Principal>;
    /**
     * / Transformation HTTP outcall requise par l'extension stripe.
     */
    transform(input: TransformationInput): Promise<TransformationOutput>;
    validatePayment(paymentId: bigint): Promise<Payment | null>;
}
