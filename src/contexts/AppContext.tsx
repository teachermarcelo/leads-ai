import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AiInteraction,
  AuditLog,
  Campaign,
  ConsentRecord,
  DEFAULT_PLANS,
  DemoRequest,
  LandingPage,
  Lead,
  LeadStage,
  MemberRole,
  Organization,
  OrgMember,
  PlanConfig,
  PlanId,
  PlatformSettings,
  PublicInquiry,
  slugify,
  Subscription,
  TaskItem,
  TrackedLink,
  UserProfile,
} from '../types';

const SUPER_ADMIN_EMAIL = 'marcellospropaganda@gmail.com';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AdminSessionState {
  token: string | null;
  email: string | null;
  mustResetPassword: boolean;
}

interface AppContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isSuperAdmin: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  // Admin password session (in-memory Bearer token)
  adminSession: AdminSessionState;
  loginAdminPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  resetAdminPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdminPassword: () => Promise<void>;
  // Firebase Auth
  signInWithGoogle: () => Promise<void>;
  signOutAll: () => Promise<void>;
  // Multi-tenant organizations
  organizations: Organization[];
  activeOrg: Organization | null;
  activeOrgId: string | null;
  activeMemberRole: MemberRole;
  selectOrg: (orgId: string) => void;
  // Active tenant collections
  leads: Lead[];
  tasks: TaskItem[];
  campaigns: Campaign[];
  landingPages: LandingPage[];
  members: OrgMember[];
  aiInteractions: AiInteraction[];
  consents: ConsentRecord[];
  auditLogs: AuditLog[];
  trackedLinks: TrackedLink[];
  publicInquiries: PublicInquiry[];
  dataLoading: boolean;
  // Global SaaS collections
  plans: PlanConfig[];
  subscriptions: Subscription[];
  demoRequests: DemoRequest[];
  allUsers: UserProfile[];
  platformSettings: PlatformSettings;
  // Notifications / Toasts
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
  // CRUD actions
  createOrganization: (input: {
    name: string;
    cnpj?: string;
    oabSection?: string;
    email?: string;
    phone?: string;
    city?: string;
    state?: string;
    planId: PlanId;
  }) => Promise<string | null>;
  updateOrganization: (orgId: string, patch: Partial<Organization>) => Promise<void>;
  createLead: (input: Omit<Lead, 'id' | 'orgId' | 'createdBy' | 'createdAt' | 'updatedAt'>) => Promise<string | null>;
  updateLead: (leadId: string, patch: Partial<Lead>) => Promise<void>;
  updateLeadStage: (leadId: string, status: LeadStage) => Promise<void>;
  deleteLead: (leadId: string) => Promise<void>;
  createTask: (input: Omit<TaskItem, 'id' | 'orgId' | 'createdBy' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTask: (taskId: string, patch: Partial<TaskItem>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  createCampaign: (input: Omit<Campaign, 'id' | 'orgId' | 'createdBy' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCampaign: (campaignId: string, patch: Partial<Campaign>) => Promise<void>;
  createLandingPage: (input: Omit<LandingPage, 'id' | 'orgId' | 'viewsCount' | 'submissionsCount' | 'createdBy' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateLandingPage: (page: LandingPage, patch: Partial<LandingPage>) => Promise<void>;
  deleteLandingPage: (page: LandingPage) => Promise<void>;
  createTrackedLink: (input: {
    title: string;
    legalArea: string;
    topic: string;
    city: string;
    state: string;
    whatsappPhone: string;
    prefilledMessage: string;
  }) => Promise<string | null>;
  toggleTrackedLinkActive: (link: TrackedLink) => Promise<void>;
  deleteTrackedLink: (link: TrackedLink) => Promise<void>;
  convertInquiryToLead: (inquiry: PublicInquiry) => Promise<string | null>;
  updateInquiryStatus: (inquiryId: string, status: PublicInquiry['status']) => Promise<void>;
  addMember: (input: { userId?: string; email: string; displayName: string; role: MemberRole }) => Promise<void>;
  updateMember: (memberId: string, patch: Partial<OrgMember>) => Promise<void>;
  recordConsent: (input: Omit<ConsentRecord, 'id' | 'orgId' | 'createdBy' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateConsent: (consentId: string, patch: Partial<ConsentRecord>) => Promise<void>;
  recordAiInteraction: (input: Omit<AiInteraction, 'id' | 'orgId' | 'userId' | 'userName' | 'createdAt'>) => Promise<void>;
  savePlan: (plan: PlanConfig) => Promise<void>;
  saveSubscription: (sub: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  updateDemoRequestStatus: (reqId: string, status: DemoRequest['status']) => Promise<void>;
  savePlatformSettings: (settings: Omit<PlatformSettings, 'updatedAt'>) => Promise<void>;
  seedDemoIsolationData: () => Promise<void>;
  refreshGlobalAdminData: () => Promise<void>;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: 'JURÍDICO LEADS AI',
  slogan: 'Tecnologia e inteligência para uma gestão jurídica mais eficiente.',
  aiEnabled: true,
  termsOfUse:
    'O JURÍDICO LEADS AI é uma plataforma tecnológica e administrativa de apoio à gestão de marketing jurídico e atendimento. Não promete resultados judiciais, não garante contratação e não substitui a avaliação privativa de advogados inscritos na OAB.',
  privacyPolicy:
    'Todos os dados pessoais tratados nesta plataforma observam a LGPD (Lei nº 13.709/2018), com isolamento lógico por escritório (multi-tenant), registro de consentimento, minimização de coleta e trilha de auditoria.',
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem('jl_theme') === 'dark' ? 'dark' : 'light';
  });

  const [adminSession, setAdminSession] = useState<AdminSessionState>({
    token: null,
    email: null,
    mustResetPassword: false,
  });

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);
  const [activeMemberRole, setActiveMemberRole] = useState<MemberRole>('OFFICE_ADMIN');

  const [leads, setLeads] = useState<Lead[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [landingPages, setLandingPages] = useState<LandingPage[]>([]);
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [aiInteractions, setAiInteractions] = useState<AiInteraction[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [trackedLinks, setTrackedLinks] = useState<TrackedLink[]>([]);
  const [publicInquiries, setPublicInquiries] = useState<PublicInquiry[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [plans, setPlans] = useState<PlanConfig[]>(DEFAULT_PLANS);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [demoRequests, setDemoRequests] = useState<DemoRequest[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isSuperAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === SUPER_ADMIN_EMAIL
  );

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = makeSafeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('jl_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Load public plans & platform settings once
  useEffect(() => {
    let active = true;
    async function loadPublicMetadata() {
      try {
        const plansSnap = await getDocs(query(collection(db, 'plans'), limit(10)));
        if (active && !plansSnap.empty) {
          const loaded = plansSnap.docs.map((d) => ({ ...d.data() } as PlanConfig));
          loaded.sort((a, b) => a.priceMonthly - b.priceMonthly);
          setPlans(loaded);
        }
      } catch {
        // Fallback to DEFAULT_PLANS when not yet initialized
      }
      try {
        const settingsSnap = await getDoc(doc(db, 'platformSettings', 'general'));
        if (active && settingsSnap.exists()) {
          setPlatformSettings(settingsSnap.data() as PlatformSettings);
        }
      } catch {
        // Fallback to DEFAULT_SETTINGS
      }
    }
    void loadPublicMetadata();
    return () => {
      active = false;
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setProfile(null);
        setOrganizations([]);
        setActiveOrgId(null);
        setLeads([]);
        setTasks([]);
        setCampaigns([]);
        setLandingPages([]);
        setMembers([]);
        setAiInteractions([]);
        setConsents([]);
        setAuditLogs([]);
        setTrackedLinks([]);
        setPublicInquiries([]);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          const role: UserProfile['globalRole'] =
            fbUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL && fbUser.emailVerified
              ? 'SUPER_ADMIN'
              : 'USER';
          const newProfile = {
            uid: fbUser.uid,
            email: fbUser.email || 'usuario@escritorio.com',
            displayName: (fbUser.displayName || fbUser.email?.split('@')[0] || 'Usuário').slice(0, 120),
            ...(fbUser.photoURL ? { photoURL: fbUser.photoURL.slice(0, 500) } : {}),
            globalRole: role,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          setProfile({
            uid: fbUser.uid,
            email: newProfile.email,
            displayName: newProfile.displayName,
            photoURL: fbUser.photoURL || undefined,
            globalRole: role,
          });
        }
      } catch (err) {
        console.error('Perfil não carregado:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Load accessible organizations once authenticated
  const loadOrganizations = useCallback(async () => {
    if (!user) return;
    try {
      const orgsRef = collection(db, 'organizations');
      const q = isSuperAdmin
        ? query(orgsRef, orderBy('createdAt', 'desc'), limit(50))
        : query(orgsRef, where('ownerId', '==', user.uid), limit(25));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ ...d.data(), id: d.id } as Organization));

      // If regular user belongs to a defaultOrgId they don't own, fetch it via getDoc
      if (!isSuperAdmin && profile?.defaultOrgId && !list.some((o) => o.id === profile.defaultOrgId)) {
        try {
          const extra = await getDoc(doc(db, 'organizations', profile.defaultOrgId));
          if (extra.exists()) {
            list.push({ ...extra.data(), id: extra.id } as Organization);
          }
        } catch {
          // Membership may have been revoked
        }
      }

      setOrganizations(list);
      setActiveOrgId((prev) => {
        if (prev && list.some((o) => o.id === prev)) return prev;
        if (profile?.defaultOrgId && list.some((o) => o.id === profile.defaultOrgId)) {
          return profile.defaultOrgId;
        }
        return list[0]?.id ?? null;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'organizations');
    }
  }, [user, isSuperAdmin, profile?.defaultOrgId]);

  useEffect(() => {
    if (authReady && user) {
      void loadOrganizations();
    }
  }, [authReady, user, loadOrganizations]);

  // Live subscriptions for active organization (strictly scoped & bounded)
  useEffect(() => {
    if (!authReady || !user || !activeOrgId) {
      setLeads([]);
      setTasks([]);
      setCampaigns([]);
      setLandingPages([]);
      setMembers([]);
      setAiInteractions([]);
      setConsents([]);
      setAuditLogs([]);
      setTrackedLinks([]);
      setPublicInquiries([]);
      return;
    }

    setDataLoading(true);
    const unsubs: (() => void)[] = [];

    // Resolve member role for active org
    if (isSuperAdmin) {
      setActiveMemberRole('SUPER_ADMIN');
    } else {
      getDoc(doc(db, 'organizations', activeOrgId, 'members', user.uid))
        .then((snap) => {
          if (snap.exists()) {
            setActiveMemberRole((snap.data().role as MemberRole) || 'OFFICE_ADMIN');
          } else {
            setActiveMemberRole('OFFICE_ADMIN');
          }
        })
        .catch(() => setActiveMemberRole('VIEWER'));
    }

    const subscribeCol = <T,>(
      subPath: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      maxItems = 100
    ) => {
      const fullPath = `organizations/${activeOrgId}/${subPath}`;
      const q = query(
        collection(db, fullPath),
        where('orgId', '==', activeOrgId),
        limit(maxItems)
      );
      const unsub = onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map((d) => ({ ...d.data(), id: d.id } as T));
          setter(items);
          setDataLoading(false);
        },
        (err) => {
          setDataLoading(false);
          // Audit logs are restricted to OFFICE_ADMIN/SUPER_ADMIN
          if (subPath === 'auditLogs') return;
          handleFirestoreError(err, OperationType.LIST, fullPath);
        }
      );
      unsubs.push(unsub);
    };

    subscribeCol<Lead>('leads', setLeads, 150);
    subscribeCol<TaskItem>('tasks', setTasks, 100);
    subscribeCol<Campaign>('campaigns', setCampaigns, 50);
    subscribeCol<LandingPage>('landingPages', setLandingPages, 50);
    subscribeCol<OrgMember>('members', setMembers, 50);
    subscribeCol<AiInteraction>('aiInteractions', setAiInteractions, 50);
    subscribeCol<ConsentRecord>('consents', setConsents, 80);
    subscribeCol<AuditLog>('auditLogs', setAuditLogs, 60);
    subscribeCol<TrackedLink>('trackedLinks', setTrackedLinks, 80);

    // Subscribe to public inquiries (Super Admin sees all; office members see org-scoped inquiries)
    const inquiriesQuery = isSuperAdmin
      ? query(collection(db, 'publicInquiries'), limit(120))
      : query(collection(db, 'publicInquiries'), where('orgId', '==', activeOrgId), limit(120));

    const unsubInquiries = onSnapshot(
      inquiriesQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ ...d.data(), id: d.id } as PublicInquiry));
        setPublicInquiries(list);
      },
      (err) => {
        console.warn('Public inquiries subscription warning:', err);
      }
    );
    unsubs.push(unsubInquiries);

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, user, activeOrgId, isSuperAdmin]);

  // Global admin collections loader
  const refreshGlobalAdminData = useCallback(async () => {
    if (!user || !isSuperAdmin) return;
    try {
      const [subsSnap, demosSnap, usersSnap, plansSnap] = await Promise.all([
        getDocs(query(collection(db, 'subscriptions'), limit(100))),
        getDocs(query(collection(db, 'demoRequests'), limit(100))),
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'plans'), limit(10))),
      ]);
      setSubscriptions(subsSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Subscription)));
      setDemoRequests(demosSnap.docs.map((d) => ({ ...d.data(), id: d.id } as DemoRequest)));
      setAllUsers(usersSnap.docs.map((d) => ({ ...d.data(), uid: d.id } as UserProfile)));
      if (!plansSnap.empty) {
        const list = plansSnap.docs.map((d) => ({ ...d.data() } as PlanConfig));
        list.sort((a, b) => a.priceMonthly - b.priceMonthly);
        setPlans(list);
      }
      await loadOrganizations();
    } catch (err) {
      console.error('Erro ao carregar dados globais:', err);
    }
  }, [user, isSuperAdmin, loadOrganizations]);

  useEffect(() => {
    if (authReady && isSuperAdmin) {
      void refreshGlobalAdminData();
    }
  }, [authReady, isSuperAdmin, refreshGlobalAdminData]);

  // Helper to append immutable audit trail
  const logAudit = useCallback(
    async (orgId: string, action: string, entityType: string, details: string, entityId?: string) => {
      if (!user) return;
      try {
        const logId = makeSafeId('aud');
        await setDoc(doc(db, 'organizations', orgId, 'auditLogs', logId), {
          orgId,
          userId: user.uid,
          userEmail: (user.email || 'sistema@juridicoleads.ai').slice(0, 200),
          action: action.slice(0, 120),
          entityType: entityType.slice(0, 80),
          ...(entityId ? { entityId: entityId.slice(0, 128) } : {}),
          details: details.slice(0, 600),
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking audit write
      }
    },
    [user]
  );

  // Admin password server auth (in-memory Bearer token)
  const loginAdminPassword = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Falha na autenticação administrativa.' };
      }
      setAdminSession({
        token: data.token,
        email: data.email,
        mustResetPassword: Boolean(data.mustResetPassword),
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erro de conexão com o servidor de autenticação.' };
    }
  }, []);

  const resetAdminPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!adminSession.token) {
        return { ok: false, error: 'Sessão administrativa expirada.' };
      }
      try {
        const res = await fetch('/api/admin/auth/reset-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminSession.token}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Não foi possível redefinir a senha.' };
        }
        setAdminSession({
          token: data.token,
          email: data.email,
          mustResetPassword: false,
        });
        notify('success', 'Senha administrativa redefinida com segurança.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erro de rede ao redefinir a senha.' };
      }
    },
    [adminSession.token, notify]
  );

  const logoutAdminPassword = useCallback(async () => {
    if (adminSession.token) {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminSession.token}` },
      }).catch(() => undefined);
    }
    setAdminSession({ token: null, email: null, mustResetPassword: false });
  }, [adminSession.token]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', 'Autenticação realizada com sucesso.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível concluir o login.';
      notify('error', msg);
    }
  }, [notify]);

  const signOutAll = useCallback(async () => {
    await logoutAdminPassword();
    await firebaseSignOut(auth);
    notify('info', 'Sessão encerrada com segurança.');
  }, [logoutAdminPassword, notify]);

  const selectOrg = useCallback((orgId: string) => {
    setActiveOrgId(orgId);
  }, []);

  // --- CRUD OPERATIONS ---
  const createOrganization: AppContextValue['createOrganization'] = useCallback(
    async (input) => {
      if (!user) return null;
      const orgId = makeSafeId('org');
      const selectedPlan = plans.find((p) => p.id === input.planId) || DEFAULT_PLANS[0];
      const baseSlug = slugify(input.name) || 'escritorio';
      const slug = `${baseSlug}-${orgId.slice(-4)}`.slice(0, 96);

      try {
        const orgDoc = {
          id: orgId,
          name: input.name.trim().slice(0, 160),
          slug,
          ...(input.cnpj ? { cnpj: input.cnpj.trim().slice(0, 32) } : {}),
          ...(input.oabSection ? { oabSection: input.oabSection.trim().slice(0, 40) } : {}),
          ...(input.email ? { email: input.email.trim().slice(0, 200) } : {}),
          ...(input.phone ? { phone: input.phone.trim().slice(0, 40) } : {}),
          ...(input.city ? { city: input.city.trim().slice(0, 100) } : {}),
          ...(input.state ? { state: input.state.trim().toUpperCase().slice(0, 4) } : {}),
          planId: input.planId,
          status: 'active' as const,
          ownerId: user.uid,
          aiQuotaMonthly: selectedPlan.aiQuotaMonthly,
          aiUsedThisMonth: 0,
          maxUsers: selectedPlan.maxUsers,
          maxLeads: selectedPlan.maxLeads,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(doc(db, 'organizations', orgId), orgDoc);
        await setDoc(doc(db, 'organizations', orgId, 'members', user.uid), {
          userId: user.uid,
          orgId,
          email: (user.email || 'admin@escritorio.com').slice(0, 200),
          displayName: (user.displayName || 'Administrador').slice(0, 120),
          role: 'OFFICE_ADMIN',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (isSuperAdmin) {
          const subId = makeSafeId('sub');
          const due = new Date();
          due.setDate(due.getDate() + 30);
          await setDoc(doc(db, 'subscriptions', subId), {
            orgId,
            orgName: orgDoc.name,
            planId: selectedPlan.id,
            planName: selectedPlan.name,
            priceMonthly: selectedPlan.priceMonthly,
            status: 'ativa',
            billingMode: 'manual',
            dueDate: due.toISOString().slice(0, 10),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await logAudit(orgId, 'CRIAR_ESCRITORIO', 'organization', `Escritório ${orgDoc.name} cadastrado.`, orgId);
        await loadOrganizations();
        setActiveOrgId(orgId);
        notify('success', `Escritório "${orgDoc.name}" criado com isolamento multiempresa.`);
        return orgId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${orgId}`);
      }
    },
    [user, plans, isSuperAdmin, logAudit, loadOrganizations, notify]
  );

  const updateOrganization: AppContextValue['updateOrganization'] = useCallback(
    async (orgId, patch) => {
      if (!user) return;
      try {
        const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
        const allowed = ['name', 'cnpj', 'oabSection', 'email', 'phone', 'city', 'state', 'planId', 'status', 'aiQuotaMonthly', 'maxUsers', 'maxLeads'] as const;
        for (const k of allowed) {
          if (patch[k] !== undefined) clean[k] = patch[k];
        }
        await updateDoc(doc(db, 'organizations', orgId), clean);
        await logAudit(orgId, 'ATUALIZAR_ESCRITORIO', 'organization', 'Configurações do escritório atualizadas.', orgId);
        await loadOrganizations();
        notify('success', 'Escritório atualizado.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${orgId}`);
      }
    },
    [user, logAudit, loadOrganizations, notify]
  );

  const createLead: AppContextValue['createLead'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return null;
      const leadId = makeSafeId('lead');
      try {
        const payload: Record<string, unknown> = {
          orgId: activeOrgId,
          fullName: input.fullName.trim().slice(0, 160),
          specialty: input.specialty,
          category: input.category.trim().slice(0, 120),
          status: input.status || 'novo_contato',
          source: (input.source || 'Cadastro manual').trim().slice(0, 120),
          consentAccepted: Boolean(input.consentAccepted),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.phone) payload.phone = input.phone.trim().slice(0, 40);
        if (input.email) payload.email = input.email.trim().slice(0, 200);
        if (input.campaignId) payload.campaignId = input.campaignId.slice(0, 128);
        if (input.assigneeId) payload.assigneeId = input.assigneeId.slice(0, 128);
        if (input.assigneeName) payload.assigneeName = input.assigneeName.slice(0, 120);
        if (input.tags && input.tags.length > 0) payload.tags = input.tags.slice(0, 10).map((t) => t.slice(0, 40));
        if (input.notes) payload.notes = input.notes.trim().slice(0, 3000);
        if (input.triageSummary) payload.triageSummary = input.triageSummary.trim().slice(0, 3000);
        if (input.preferredChannel) payload.preferredChannel = input.preferredChannel.slice(0, 60);
        if (input.inssRequested) payload.inssRequested = input.inssRequested.slice(0, 40);
        if (input.inssStatus) payload.inssStatus = input.inssStatus.slice(0, 60);
        if (input.employmentActive) payload.employmentActive = input.employmentActive.slice(0, 40);
        if (input.employmentPeriod) payload.employmentPeriod = input.employmentPeriod.slice(0, 120);
        if (input.hasLawsuit) payload.hasLawsuit = input.hasLawsuit.slice(0, 40);
        if (input.city) payload.city = input.city.trim().slice(0, 100);
        if (input.state) payload.state = input.state.trim().toUpperCase().slice(0, 4);
        if (input.inboundChannel) payload.inboundChannel = input.inboundChannel;
        if (input.whatsappRef) payload.whatsappRef = input.whatsappRef.trim().slice(0, 120);
        if (input.utmSource) payload.utmSource = input.utmSource.trim().slice(0, 100);
        if (input.utmCampaign) payload.utmCampaign = input.utmCampaign.trim().slice(0, 100);

        await setDoc(doc(db, 'organizations', activeOrgId, 'leads', leadId), payload);
        if (input.consentAccepted) {
          const cid = makeSafeId('lgpd');
          await setDoc(doc(db, 'organizations', activeOrgId, 'consents', cid), {
            orgId: activeOrgId,
            subjectName: payload.fullName,
            ...(payload.email ? { subjectEmail: payload.email } : {}),
            requestType: 'consentimento',
            status: 'registrado',
            legalBasis: 'Consentimento do titular para triagem administrativa (Art. 7º, I LGPD)',
            notes: `Origem: ${payload.source}`,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await logAudit(activeOrgId, 'CRIAR_CONTATO', 'lead', `Contato ${payload.fullName} registrado.`, leadId);
        notify('success', `Contato "${payload.fullName}" salvo no CRM.`);
        return leadId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/leads/${leadId}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const updateLead: AppContextValue['updateLead'] = useCallback(
    async (leadId, patch) => {
      if (!user || !activeOrgId) return;
      try {
        const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
        const allowed = [
          'fullName', 'phone', 'email', 'specialty', 'category', 'status', 'source',
          'campaignId', 'assigneeId', 'assigneeName', 'tags', 'notes', 'triageSummary',
          'preferredChannel', 'inssRequested', 'inssStatus', 'employmentActive',
          'employmentPeriod', 'hasLawsuit', 'city', 'state', 'inboundChannel',
          'whatsappRef', 'utmSource', 'utmCampaign',
        ] as const;
        for (const k of allowed) {
          if (patch[k] !== undefined) clean[k] = patch[k];
        }
        await updateDoc(doc(db, 'organizations', activeOrgId, 'leads', leadId), clean);
        await logAudit(activeOrgId, 'ATUALIZAR_CONTATO', 'lead', `Contato ${leadId} atualizado.`, leadId);
        notify('success', 'Contato atualizado.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/leads/${leadId}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const updateLeadStage = useCallback(
    async (leadId: string, status: LeadStage) => {
      if (!user || !activeOrgId) return;
      try {
        await updateDoc(doc(db, 'organizations', activeOrgId, 'leads', leadId), {
          status,
          updatedAt: serverTimestamp(),
        });
        await logAudit(activeOrgId, 'MOVER_PIPELINE', 'lead', `Etapa alterada para ${status}.`, leadId);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/leads/${leadId}`);
      }
    },
    [user, activeOrgId, logAudit]
  );

  const deleteLead = useCallback(
    async (leadId: string) => {
      if (!user || !activeOrgId) return;
      try {
        await deleteDoc(doc(db, 'organizations', activeOrgId, 'leads', leadId));
        await logAudit(activeOrgId, 'EXCLUIR_CONTATO', 'lead', `Contato ${leadId} excluído.`, leadId);
        notify('info', 'Contato removido.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `organizations/${activeOrgId}/leads/${leadId}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const createTask: AppContextValue['createTask'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return;
      const taskId = makeSafeId('task');
      try {
        const payload: Record<string, unknown> = {
          orgId: activeOrgId,
          title: input.title.trim().slice(0, 200),
          type: input.type,
          dueDate: input.dueDate,
          status: input.status || 'pendente',
          priority: input.priority || 'media',
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.leadId) payload.leadId = input.leadId.slice(0, 128);
        if (input.leadName) payload.leadName = input.leadName.slice(0, 160);
        if (input.description) payload.description = input.description.slice(0, 1500);
        if (input.dueTime) payload.dueTime = input.dueTime.slice(0, 16);
        if (input.assigneeId) payload.assigneeId = input.assigneeId.slice(0, 128);
        if (input.assigneeName) payload.assigneeName = input.assigneeName.slice(0, 120);

        await setDoc(doc(db, 'organizations', activeOrgId, 'tasks', taskId), payload);
        notify('success', 'Atividade registrada na agenda.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/tasks/${taskId}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const updateTask: AppContextValue['updateTask'] = useCallback(
    async (taskId, patch) => {
      if (!user || !activeOrgId) return;
      try {
        await updateDoc(doc(db, 'organizations', activeOrgId, 'tasks', taskId), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/tasks/${taskId}`);
      }
    },
    [user, activeOrgId]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user || !activeOrgId) return;
      try {
        await deleteDoc(doc(db, 'organizations', activeOrgId, 'tasks', taskId));
        notify('info', 'Tarefa removida.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `organizations/${activeOrgId}/tasks/${taskId}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const createCampaign: AppContextValue['createCampaign'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return;
      const cid = makeSafeId('camp');
      try {
        await setDoc(doc(db, 'organizations', activeOrgId, 'campaigns', cid), {
          orgId: activeOrgId,
          name: input.name.trim().slice(0, 160),
          channel: input.channel,
          specialty: input.specialty,
          dataOrigin: input.dataOrigin || 'manual',
          status: input.status || 'ativa',
          budget: Number(input.budget) || 0,
          spent: Number(input.spent) || 0,
          impressions: Number(input.impressions) || 0,
          clicks: Number(input.clicks) || 0,
          leadsCount: Number(input.leadsCount) || 0,
          appointmentsCount: Number(input.appointmentsCount) || 0,
          ...(input.startDate ? { startDate: input.startDate } : {}),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAudit(activeOrgId, 'CRIAR_CAMPANHA', 'campaign', `Campanha ${input.name} criada.`, cid);
        notify('success', 'Campanha salva.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/campaigns/${cid}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const updateCampaign: AppContextValue['updateCampaign'] = useCallback(
    async (campaignId, patch) => {
      if (!user || !activeOrgId) return;
      try {
        await updateDoc(doc(db, 'organizations', activeOrgId, 'campaigns', campaignId), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        notify('success', 'Campanha atualizada.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/campaigns/${campaignId}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const createLandingPage: AppContextValue['createLandingPage'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return;
      const pageId = makeSafeId('lp');
      const safeSlug = slugify(input.slug || input.title) || `pagina-${pageId.slice(-4)}`;
      try {
        const baseData = {
          orgId: activeOrgId,
          title: input.title.trim().slice(0, 160),
          slug: safeSlug,
          template: input.template,
          specialty: input.specialty,
          headline: input.headline.trim().slice(0, 240),
          ...(input.subheadline ? { subheadline: input.subheadline.trim().slice(0, 500) } : {}),
          officeName: input.officeName.trim().slice(0, 160),
          privacyNotice: input.privacyNotice.trim().slice(0, 1000),
          sections: (input.sections || []).slice(0, 8),
          published: Boolean(input.published),
          viewsCount: 0,
          submissionsCount: 0,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(doc(db, 'organizations', activeOrgId, 'landingPages', pageId), baseData);
        if (baseData.published) {
          await setDoc(doc(db, 'publicLandingPages', safeSlug), baseData);
        }
        await logAudit(activeOrgId, 'CRIAR_LANDING_PAGE', 'landingPage', `Landing Page /lp/${safeSlug} criada.`, pageId);
        notify('success', `Landing Page "${baseData.title}" criada.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/landingPages/${pageId}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const updateLandingPage: AppContextValue['updateLandingPage'] = useCallback(
    async (page, patch) => {
      if (!user || !activeOrgId) return;
      try {
        const merged = {
          ...page,
          ...patch,
          updatedAt: serverTimestamp(),
        };
        const { id: _ignore, ...writable } = merged;
        await updateDoc(doc(db, 'organizations', activeOrgId, 'landingPages', page.id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });

        const pubRef = doc(db, 'publicLandingPages', merged.slug);
        if (merged.published) {
          const existingPub = await getDoc(pubRef);
          if (existingPub.exists()) {
            await updateDoc(pubRef, { ...patch, updatedAt: serverTimestamp() });
          } else {
            await setDoc(pubRef, {
              ...writable,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          await deleteDoc(pubRef).catch(() => undefined);
        }
        notify('success', 'Landing Page atualizada.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/landingPages/${page.id}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const deleteLandingPage: AppContextValue['deleteLandingPage'] = useCallback(
    async (page) => {
      if (!user || !activeOrgId) return;
      try {
        await deleteDoc(doc(db, 'organizations', activeOrgId, 'landingPages', page.id));
        await deleteDoc(doc(db, 'publicLandingPages', page.slug)).catch(() => undefined);
        notify('info', 'Landing Page removida.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `organizations/${activeOrgId}/landingPages/${page.id}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const createTrackedLink: AppContextValue['createTrackedLink'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return null;
      const org = organizations.find((o) => o.id === activeOrgId);
      const digitsOnly = input.whatsappPhone.replace(/\D/g, '').slice(0, 20);
      if (digitsOnly.length < 10) {
        notify('error', 'Informe um número de WhatsApp válido com DDD (ex: 5511999999999).');
        return null;
      }
      const normalizedPhone = digitsOnly.startsWith('55') ? digitsOnly : `55${digitsOnly}`;
      const baseSlug = slugify(`${input.city}-${input.topic}`).slice(0, 28) || 'link';
      const code = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        const payload = {
          orgId: activeOrgId,
          code,
          title: input.title.trim().slice(0, 140),
          officeName: (org?.name || 'Escritório Jurídico').slice(0, 140),
          legalArea: input.legalArea.trim().slice(0, 100),
          topic: input.topic.trim().slice(0, 140),
          city: input.city.trim().slice(0, 100),
          state: input.state.trim().toUpperCase().slice(0, 4),
          whatsappPhone: normalizedPhone,
          prefilledMessage: input.prefilledMessage.trim().slice(0, 500),
          clicksCount: 0,
          active: true,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'organizations', activeOrgId, 'trackedLinks', code), payload);
        await setDoc(doc(db, 'publicTrackedLinks', code), payload);
        await logAudit(
          activeOrgId,
          'CRIAR_LINK_WHATSAPP',
          'trackedLink',
          `Link rastreado /w/${code} criado para ${payload.city}/${payload.state} (${payload.topic}).`,
          code
        );
        notify('success', `Link rastreado /w/${code} criado com sucesso!`);
        return code;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/trackedLinks/${code}`);
      }
    },
    [user, activeOrgId, organizations, logAudit, notify]
  );

  const toggleTrackedLinkActive: AppContextValue['toggleTrackedLinkActive'] = useCallback(
    async (link) => {
      if (!user || !activeOrgId) return;
      const nextActive = !link.active;
      try {
        await updateDoc(doc(db, 'organizations', activeOrgId, 'trackedLinks', link.id), {
          active: nextActive,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'publicTrackedLinks', link.code), {
          active: nextActive,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
        notify('info', nextActive ? 'Link rastreado reativado.' : 'Link rastreado pausado.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/trackedLinks/${link.id}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const deleteTrackedLink: AppContextValue['deleteTrackedLink'] = useCallback(
    async (link) => {
      if (!user || !activeOrgId) return;
      try {
        await deleteDoc(doc(db, 'organizations', activeOrgId, 'trackedLinks', link.id));
        await deleteDoc(doc(db, 'publicTrackedLinks', link.code)).catch(() => undefined);
        notify('info', 'Link rastreado excluído.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `organizations/${activeOrgId}/trackedLinks/${link.id}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const updateInquiryStatus: AppContextValue['updateInquiryStatus'] = useCallback(
    async (inquiryId, status) => {
      if (!user) return;
      try {
        await updateDoc(doc(db, 'publicInquiries', inquiryId), {
          status,
          updatedAt: serverTimestamp(),
        });
        notify('success', 'Status do pedido atualizado.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `publicInquiries/${inquiryId}`);
      }
    },
    [user, notify]
  );

  const convertInquiryToLead: AppContextValue['convertInquiryToLead'] = useCallback(
    async (inquiry) => {
      if (!user || !activeOrgId) return null;
      const lowerArea = inquiry.legalArea.toLowerCase();
      const specialty = lowerArea.includes('previd')
        ? 'previdenciario'
        : lowerArea.includes('trabalh')
        ? 'trabalhista'
        : 'outros';
      const leadId = await createLead({
        fullName: inquiry.fullName,
        phone: inquiry.whatsapp,
        email: inquiry.email,
        specialty,
        category: `${inquiry.legalArea} — ${inquiry.topic}`.slice(0, 120),
        status: 'novo_contato',
        source: `Tira-Dúvidas (${inquiry.city}/${inquiry.state})`,
        city: inquiry.city,
        state: inquiry.state,
        inboundChannel: inquiry.sourceChannel === 'whatsapp_rastreado' ? 'whatsapp_link' : 'tira_duvidas',
        whatsappRef: inquiry.referralCode || 'tira_duvidas_publico',
        utmSource: inquiry.utmSource || 'organico_viral',
        preferredChannel: 'WhatsApp',
        notes: `Dúvida / Dor registrada: ${inquiry.question}`,
        triageSummary: inquiry.aiClaritySummary,
        consentAccepted: inquiry.consentAccepted,
      });
      if (leadId) {
        await updateDoc(doc(db, 'publicInquiries', inquiry.id), {
          status: 'convertido_crm',
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }
      return leadId;
    },
    [user, activeOrgId, createLead]
  );

  const addMember: AppContextValue['addMember'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return;
      const memberId = (input.userId?.trim() || makeSafeId('usr')).replace(/[^a-zA-Z0-9_-]/g, '');
      try {
        await setDoc(doc(db, 'organizations', activeOrgId, 'members', memberId), {
          userId: memberId,
          orgId: activeOrgId,
          email: input.email.trim().toLowerCase().slice(0, 200),
          displayName: input.displayName.trim().slice(0, 120),
          role: input.role,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAudit(activeOrgId, 'ADICIONAR_MEMBRO', 'member', `Usuário ${input.email} adicionado como ${input.role}.`, memberId);
        notify('success', `Membro "${input.displayName}" adicionado.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/members/${memberId}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const updateMember: AppContextValue['updateMember'] = useCallback(
    async (memberId, patch) => {
      if (!user || !activeOrgId) return;
      try {
        const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.displayName) clean.displayName = patch.displayName;
        if (patch.role) clean.role = patch.role;
        if (patch.status) clean.status = patch.status;
        await updateDoc(doc(db, 'organizations', activeOrgId, 'members', memberId), clean);
        await logAudit(activeOrgId, 'ATUALIZAR_MEMBRO', 'member', `Permissões de ${memberId} atualizadas.`, memberId);
        notify('success', 'Permissões do usuário atualizadas.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/members/${memberId}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const recordConsent: AppContextValue['recordConsent'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return;
      const cid = makeSafeId('lgpd');
      try {
        await setDoc(doc(db, 'organizations', activeOrgId, 'consents', cid), {
          orgId: activeOrgId,
          subjectName: input.subjectName.trim().slice(0, 160),
          ...(input.subjectEmail ? { subjectEmail: input.subjectEmail.trim().slice(0, 200) } : {}),
          requestType: input.requestType,
          status: input.status || 'registrado',
          legalBasis: input.legalBasis.trim().slice(0, 160),
          ...(input.notes ? { notes: input.notes.trim().slice(0, 1000) } : {}),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAudit(activeOrgId, 'REGISTRO_LGPD', 'consent', `Registro LGPD (${input.requestType}) para ${input.subjectName}.`, cid);
        notify('success', 'Registro LGPD salvo.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/consents/${cid}`);
      }
    },
    [user, activeOrgId, logAudit, notify]
  );

  const updateConsent: AppContextValue['updateConsent'] = useCallback(
    async (consentId, patch) => {
      if (!user || !activeOrgId) return;
      try {
        await updateDoc(doc(db, 'organizations', activeOrgId, 'consents', consentId), {
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
          updatedAt: serverTimestamp(),
        });
        notify('success', 'Solicitação LGPD atualizada.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrgId}/consents/${consentId}`);
      }
    },
    [user, activeOrgId, notify]
  );

  const recordAiInteraction: AppContextValue['recordAiInteraction'] = useCallback(
    async (input) => {
      if (!user || !activeOrgId) return;
      const aid = makeSafeId('ai');
      try {
        await setDoc(doc(db, 'organizations', activeOrgId, 'aiInteractions', aid), {
          orgId: activeOrgId,
          userId: user.uid,
          userName: (user.displayName || user.email || 'Operador').slice(0, 120),
          assistantType: input.assistantType,
          purpose: input.purpose.slice(0, 160),
          ...(input.leadId ? { leadId: input.leadId.slice(0, 128) } : {}),
          promptSummary: input.promptSummary.slice(0, 1000),
          responseText: input.responseText.slice(0, 24000),
          modelUsed: input.modelUsed.slice(0, 80),
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'organizations', activeOrgId), {
          aiUsedThisMonth: increment(1),
          updatedAt: serverTimestamp(),
        });
        await loadOrganizations();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrgId}/aiInteractions/${aid}`);
      }
    },
    [user, activeOrgId, loadOrganizations]
  );

  const savePlan = useCallback(
    async (plan: PlanConfig) => {
      try {
        await setDoc(doc(db, 'plans', plan.id), {
          id: plan.id,
          name: plan.name.slice(0, 60),
          priceMonthly: Number(plan.priceMonthly),
          maxUsers: Number(plan.maxUsers),
          maxLeads: Number(plan.maxLeads),
          storageMb: Number(plan.storageMb),
          aiQuotaMonthly: Number(plan.aiQuotaMonthly),
          reportsEnabled: Boolean(plan.reportsEnabled),
          updatedAt: serverTimestamp(),
        });
        await refreshGlobalAdminData();
        notify('success', `Plano ${plan.name} atualizado.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `plans/${plan.id}`);
      }
    },
    [refreshGlobalAdminData, notify]
  );

  const saveSubscription: AppContextValue['saveSubscription'] = useCallback(
    async (sub, existingId) => {
      const subId = existingId || makeSafeId('sub');
      try {
        if (existingId) {
          await updateDoc(doc(db, 'subscriptions', subId), {
            planId: sub.planId,
            planName: sub.planName,
            priceMonthly: Number(sub.priceMonthly),
            status: sub.status,
            billingMode: sub.billingMode,
            dueDate: sub.dueDate,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'subscriptions', subId), {
            ...sub,
            priceMonthly: Number(sub.priceMonthly),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshGlobalAdminData();
        notify('success', 'Assinatura salva.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `subscriptions/${subId}`);
      }
    },
    [refreshGlobalAdminData, notify]
  );

  const updateDemoRequestStatus = useCallback(
    async (reqId: string, status: DemoRequest['status']) => {
      try {
        await updateDoc(doc(db, 'demoRequests', reqId), { status });
        await refreshGlobalAdminData();
        notify('success', 'Status da demonstração atualizado.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `demoRequests/${reqId}`);
      }
    },
    [refreshGlobalAdminData, notify]
  );

  const savePlatformSettings: AppContextValue['savePlatformSettings'] = useCallback(
    async (settings) => {
      try {
        await setDoc(doc(db, 'platformSettings', 'general'), {
          ...settings,
          updatedAt: serverTimestamp(),
        });
        setPlatformSettings(settings);
        notify('success', 'Configurações gerais salvas.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'platformSettings/general');
      }
    },
    [notify]
  );

  // Explicit user-triggered seed of 2 isolated law firms (<= 10 docs total) for multi-tenant testing
  const seedDemoIsolationData = useCallback(async () => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      const orgA = 'org_silva_oliveira';
      const orgB = 'org_mendes_costa';
      const today = new Date().toISOString().slice(0, 10);

      batch.set(doc(db, 'organizations', orgA), {
        id: orgA,
        name: 'Silva & Oliveira Advocacia',
        slug: 'silva-oliveira-advocacia',
        cnpj: '34.812.900/0001-42',
        oabSection: 'OAB/SP 41.209',
        email: 'contato@silvaoliveira.adv.br',
        phone: '(11) 3180-4420',
        city: 'São Paulo',
        state: 'SP',
        planId: 'pro',
        status: 'active',
        ownerId: user.uid,
        aiQuotaMonthly: 250,
        aiUsedThisMonth: 4,
        maxUsers: 10,
        maxLeads: 2000,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgA, 'members', user.uid), {
        userId: user.uid,
        orgId: orgA,
        email: user.email || 'admin@silvaoliveira.adv.br',
        displayName: user.displayName || 'Dr. Marcelo Silva',
        role: isSuperAdmin ? 'SUPER_ADMIN' : 'OFFICE_ADMIN',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgA, 'leads', 'lead_so_1'), {
        orgId: orgA,
        fullName: 'João Pereira dos Santos',
        phone: '(11) 98412-3301',
        email: 'joao.pereira@exemplo.com',
        specialty: 'previdenciario',
        category: 'Aposentadoria por idade',
        status: 'novo_contato',
        source: 'Landing Page Previdenciária',
        city: 'São Paulo',
        state: 'SP',
        inboundChannel: 'landing_page',
        utmSource: 'google_ads',
        preferredChannel: 'WhatsApp',
        inssRequested: 'Sim',
        inssStatus: 'Negado',
        consentAccepted: true,
        notes: 'Solicitou triagem administrativa para esclarecer documentação do CNIS.',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgA, 'leads', 'lead_so_2'), {
        orgId: orgA,
        fullName: 'Ana Paula Costa',
        phone: '(11) 97221-8890',
        email: 'ana.costa@exemplo.com',
        specialty: 'trabalhista',
        category: 'Verbas rescisórias',
        status: 'em_atendimento',
        source: 'Tira-Dúvidas Viral (Campinas/SP)',
        city: 'Campinas',
        state: 'SP',
        inboundChannel: 'tira_duvidas',
        whatsappRef: 'wa_viral_campinas',
        utmSource: 'whatsapp_share',
        preferredChannel: 'Telefone',
        employmentActive: 'Não',
        employmentPeriod: '2021 a 2026',
        hasLawsuit: 'Não',
        consentAccepted: true,
        notes: 'Aguardando agendamento de consulta com advogado trabalhista.',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgA, 'leads', 'lead_so_3'), {
        orgId: orgA,
        fullName: 'Carlos Eduardo Mendes',
        phone: '(11) 99103-7712',
        specialty: 'previdenciario',
        category: 'Benefício por incapacidade',
        status: 'aguardando_analise',
        source: 'WhatsApp Rastreado (Santos/SP)',
        city: 'Santos',
        state: 'SP',
        inboundChannel: 'whatsapp_link',
        whatsappRef: 'santos-inss-2026',
        inssRequested: 'Sim',
        inssStatus: 'Aguardando perícia',
        consentAccepted: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgA, 'tasks', 'task_so_1'), {
        orgId: orgA,
        leadId: 'lead_so_1',
        leadName: 'João Pereira dos Santos',
        title: 'Retornar contato inicial e confirmar horário de consulta',
        type: 'consulta',
        dueDate: today,
        dueTime: '10:00',
        status: 'pendente',
        priority: 'alta',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgA, 'campaigns', 'camp_so_1'), {
        orgId: orgA,
        name: 'Informativo Aposentadoria 2026',
        channel: 'google_ads',
        specialty: 'previdenciario',
        dataOrigin: 'manual',
        status: 'ativa',
        budget: 2500,
        spent: 1180,
        impressions: 18400,
        clicks: 612,
        leadsCount: 34,
        appointmentsCount: 11,
        startDate: today,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Second isolated office for multi-tenant isolation verification
      batch.set(doc(db, 'organizations', orgB), {
        id: orgB,
        name: 'Mendes & Costa Advogados (Tenant B)',
        slug: 'mendes-costa-advogados',
        cnpj: '19.442.118/0001-05',
        oabSection: 'OAB/RJ 28.910',
        email: 'atendimento@mendescosta.adv.br',
        phone: '(21) 2540-9010',
        city: 'Rio de Janeiro',
        state: 'RJ',
        planId: 'business',
        status: 'active',
        ownerId: isSuperAdmin ? 'tenant_b_owner_isolated' : user.uid,
        aiQuotaMonthly: 1000,
        aiUsedThisMonth: 2,
        maxUsers: 50,
        maxLeads: 10000,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgB, 'leads', 'lead_mc_1'), {
        orgId: orgB,
        fullName: 'Fernanda Ribeiro (Isolado Tenant B)',
        phone: '(21) 98801-1234',
        specialty: 'trabalhista',
        category: 'Horas extras',
        status: 'consulta_realizada',
        source: 'Conteúdo Educativo',
        consentAccepted: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      // Seed default plans if Super Admin
      if (isSuperAdmin) {
        for (const p of DEFAULT_PLANS) {
          await setDoc(doc(db, 'plans', p.id), { ...p, updatedAt: serverTimestamp() });
        }
        await refreshGlobalAdminData();
      } else {
        await loadOrganizations();
      }

      setActiveOrgId(orgA);
      notify('success', 'Dois escritórios de demonstração (Tenant A e Tenant B) criados no Firebase!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'organizations/seed');
    }
  }, [user, isSuperAdmin, loadOrganizations, refreshGlobalAdminData, notify]);

  const activeOrg = organizations.find((o) => o.id === activeOrgId) || null;

  return (
    <AppContext.Provider
      value={{
        authReady,
        user,
        profile,
        isSuperAdmin,
        theme,
        toggleTheme,
        adminSession,
        loginAdminPassword,
        resetAdminPassword,
        logoutAdminPassword,
        signInWithGoogle,
        signOutAll,
        organizations,
        activeOrg,
        activeOrgId,
        activeMemberRole,
        selectOrg,
        leads,
        tasks,
        campaigns,
        landingPages,
        members,
        aiInteractions,
        consents,
        auditLogs,
        trackedLinks,
        publicInquiries,
        dataLoading,
        plans,
        subscriptions,
        demoRequests,
        allUsers,
        platformSettings,
        toasts,
        notify,
        dismissToast,
        createOrganization,
        updateOrganization,
        createLead,
        updateLead,
        updateLeadStage,
        deleteLead,
        createTask,
        updateTask,
        deleteTask,
        createCampaign,
        updateCampaign,
        createLandingPage,
        updateLandingPage,
        deleteLandingPage,
        createTrackedLink,
        toggleTrackedLinkActive,
        deleteTrackedLink,
        convertInquiryToLead,
        updateInquiryStatus,
        addMember,
        updateMember,
        recordConsent,
        updateConsent,
        recordAiInteraction,
        savePlan,
        saveSubscription,
        updateDemoRequestStatus,
        savePlatformSettings,
        seedDemoIsolationData,
        refreshGlobalAdminData,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className={`pointer-events-auto cursor-pointer px-4 py-3 rounded-lg border text-sm font-medium shadow-lg transition-all ${
              t.type === 'success'
                ? 'bg-[#101827] text-white border-emerald-500/50'
                : t.type === 'error'
                ? 'bg-red-950 text-red-100 border-red-500/60'
                : 'bg-[#172C49] text-white border-[#C6A15B]/50'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider.');
  return ctx;
}
