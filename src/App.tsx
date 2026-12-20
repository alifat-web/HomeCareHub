import { useEffect, useMemo, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import {
  Armchair,
  ArrowLeft,
  ArrowUpDown,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock3,
  Droplets,
  Globe2,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  UserRound,
  UsersRound,
  Wifi,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { localeLabels, translations, type Locale, type TranslationKey } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { AuthModal } from '@/components/AuthModal';
import {
  fallbackCategories,
  fallbackProviders,
  fallbackReviews,
  fallbackServices,
  type Category,
  type Provider,
  type Review,
  type Service,
} from '@/lib/catalog';
import { supabase } from '@/lib/supabase';

const iconMap: Record<string, ComponentType<IconProps>> = {
  droplets: Droplets,
  zap: Zap,
  sparkles: Sparkles,
  wifi: Wifi,
  armchair: Armchair,
  settings: Settings2,
  wrench: Wrench,
};

type View = 'home' | 'search' | 'profile';
type SortOption = 'recommended' | 'rating' | 'price' | 'response';
type FilterState = { category: string; price: string; rating: string; availability: string };
type SearchMatch = { type: 'provider' | 'service' | 'category'; label: string; detail: string; providerId?: string; categorySlug?: string };

type IconProps = { size?: string | number; strokeWidth?: string | number; className?: string };

type AuthModalMode = 'sign-in' | 'sign-up';

function App() {
  const auth = useAuth();
  const [locale, setLocale] = useState<Locale>(() => {
    const stored = localStorage.getItem('homecarehub-locale');
    return stored === 'ru' || stored === 'kk' ? stored : 'en';
  });
  const [view, setView] = useState<View>('home');
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [categories, setCategories] = useState<Category[]>(fallbackCategories);
  const [providers, setProviders] = useState<Provider[]>(fallbackProviders);
  const [services, setServices] = useState<Service[]>(fallbackServices);
  const [reviews, setReviews] = useState<Review[]>(fallbackReviews);
  const [catalogMode, setCatalogMode] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [filters, setFilters] = useState<FilterState>({ category: 'all', price: 'all', rating: 'all', availability: 'all' });
  const [sort, setSort] = useState<SortOption>('recommended');
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const t = (key: TranslationKey): string => translations[locale][key];

  useEffect(() => {
    localStorage.setItem('homecarehub-locale', locale);
  }, [locale]);

  useEffect(() => {
    let active = true;

    async function loadCatalog(): Promise<void> {
      if (!supabase) {
        setCatalogMode('fallback');
        return;
      }

      const [categoryResponse, providerResponse, serviceResponse, reviewResponse] = await Promise.all([
        supabase.from('categories').select('*').order('created_at'),
        supabase.from('providers').select('*').order('rating_avg', { ascending: false }),
        supabase.from('services').select('*').order('price'),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      ]);

      const hasError = categoryResponse.error || providerResponse.error || serviceResponse.error || reviewResponse.error;
      const hasData = categoryResponse.data?.length && providerResponse.data?.length && serviceResponse.data?.length;

      if (!active) return;
      if (hasError || !hasData) {
        setCatalogMode('fallback');
        return;
      }

      setCategories(categoryResponse.data as Category[]);
      setProviders(providerResponse.data as Provider[]);
      setServices(serviceResponse.data as Service[]);
      setReviews((reviewResponse.data ?? []) as Review[]);
      setCatalogMode('live');
    }

    void loadCatalog().catch(() => {
      if (active) setCatalogMode('fallback');
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(''), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const selectedProvider = providers.find((provider) => provider.id === selectedProviderId) ?? null;
  const compareProviders = compareIds.map((id) => providers.find((provider) => provider.id === id)).filter((provider): provider is Provider => Boolean(provider));

  const navigate = (nextView: View): void => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProvider = (provider: Provider): void => {
    setSelectedProviderId(provider.id);
    navigate('profile');
  };

  const submitSearch = (value: string = query): void => {
    setQuery(value);
    setActiveQuery(value.trim());
    setFilters((current) => ({ ...current, category: 'all' }));
    navigate('search');
  };

  const toggleCompare = (providerId: string): void => {
    setCompareIds((current) => {
      if (current.includes(providerId)) return current.filter((id) => id !== providerId);
      if (current.length >= 3) {
        setNotice(locale === 'en' ? 'Compare up to three providers at a time.' : locale === 'ru' ? 'Можно сравнить до трех мастеров.' : 'Бір уақытта үш шеберге дейін салыстыруға болады.');
        return current;
      }
      return [...current, providerId];
    });
  };

  const searchMatches = useMemo<SearchMatch[]>(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];

    const providerMatches = providers.filter((provider) => `${provider.name} ${provider.location}`.toLowerCase().includes(normalized)).slice(0, 3).map((provider) => ({
      type: 'provider' as const,
      label: provider.name,
      detail: provider.location,
      providerId: provider.id,
    }));
    const serviceMatches = services.filter((service) => `${service.title_en} ${service.title_ru} ${service.title_kk}`.toLowerCase().includes(normalized)).slice(0, 3).map((service) => ({
      type: 'service' as const,
      label: service[`title_${locale}`],
      detail: providers.find((provider) => provider.id === service.provider_id)?.name ?? '',
      providerId: service.provider_id,
    }));
    const categoryMatches = categories.filter((category) => `${category.name_en} ${category.name_ru} ${category.name_kk}`.toLowerCase().includes(normalized)).slice(0, 3).map((category) => ({
      type: 'category' as const,
      label: category[`name_${locale}`],
      detail: t('category'),
      categorySlug: category.slug,
    }));

    return [...providerMatches, ...serviceMatches, ...categoryMatches];
  }, [categories, locale, providers, query, services]);

  const filteredProviders = useMemo(() => {
    const normalized = activeQuery.toLowerCase();
    const serviceProviderIds = services.filter((service) => `${service.title_en} ${service.title_ru} ${service.title_kk}`.toLowerCase().includes(normalized)).map((service) => service.provider_id);
    const category = categories.find((item) => item.slug === filters.category);
    const categoryProviderIds = category ? services.filter((service) => service.category_id === category.id).map((service) => service.provider_id) : [];

    const next = providers.filter((provider) => {
      const queryMatch = !normalized || `${provider.name} ${provider.location}`.toLowerCase().includes(normalized) || serviceProviderIds.includes(provider.id);
      const categoryMatch = filters.category === 'all' || categoryProviderIds.includes(provider.id);
      const price = getMinimumPrice(provider.id, services);
      const priceMatch = filters.price === 'all' || (filters.price === 'underTen' && price < 10000) || (filters.price === 'tenToTwenty' && price >= 10000 && price <= 20000) || (filters.price === 'overTwenty' && price > 20000);
      const ratingMatch = filters.rating === 'all' || (filters.rating === 'four' && provider.rating_avg >= 4) || (filters.rating === 'fourFive' && provider.rating_avg >= 4.5);
      const availabilityMatch = filters.availability === 'all' || (filters.availability === 'today' && provider.availability.toLowerCase().includes('today')) || (filters.availability === 'week' && provider.availability.toLowerCase().includes('week'));
      return queryMatch && categoryMatch && priceMatch && ratingMatch && availabilityMatch;
    });

    return [...next].sort((a, b) => {
      if (sort === 'rating') return b.rating_avg - a.rating_avg;
      if (sort === 'price') return getMinimumPrice(a.id, services) - getMinimumPrice(b.id, services);
      if (sort === 'response') return a.response_time.localeCompare(b.response_time);
      return b.rating_avg * b.review_count - a.rating_avg * a.review_count;
    });
  }, [activeQuery, categories, filters, providers, services, sort]);

  const resetFilters = (): void => {
    setFilters({ category: 'all', price: 'all', rating: 'all', availability: 'all' });
    setActiveQuery('');
    setQuery('');
  };

  const localizedCategoryName = (category: Category): string => category[`name_${locale}`];
  const localizedServiceTitle = (service: Service): string => service[`title_${locale}`];
  const localizedServiceDescription = (service: Service): string => service[`description_${locale}`];
  const localizedProviderBio = (provider: Provider): string => provider[`bio_${locale}`];

  const renderIcon = (name: string, props: IconProps = {}): ReactNode => {
    const Icon = iconMap[name] ?? Wrench;
    return <Icon {...props} />;
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-[#12243e]">
      <Header
        locale={locale}
        setLocale={setLocale}
        view={view}
        navigate={navigate}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onSignIn={() => setAuthModalMode('sign-in')}
        onSignUp={() => setAuthModalMode('sign-up')}
        authModalMode={authModalMode}
        setAuthModalMode={setAuthModalMode}
        accountMenuOpen={accountMenuOpen}
        setAccountMenuOpen={setAccountMenuOpen}
        auth={auth}
        onNotice={setNotice}
        t={t}
      />

      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          locale={locale}
          t={t}
          onClose={() => setAuthModalMode(null)}
          onModeChange={setAuthModalMode}
          key={authModalMode}
        />
      )}

      {catalogMode === 'fallback' && (
        <div className="mx-auto max-w-7xl px-5 pt-4 lg:px-8">
          <div className="flex items-center gap-2 rounded-2xl border border-[#dbe6f6] bg-[#eef5ff] px-4 py-3 text-sm font-medium text-[#33609c]">
            <CircleCheck size={17} />
            {t('dataFallback')}
          </div>
        </div>
      )}

      <main>
        {view === 'home' && (
          <HomePage
            t={t}
            locale={locale}
            query={query}
            setQuery={setQuery}
            onSearch={submitSearch}
            searchMatches={searchMatches}
            onMatch={(match) => {
              if (match.providerId) {
                const provider = providers.find((item) => item.id === match.providerId);
                if (provider) openProvider(provider);
              } else if (match.categorySlug) {
                setFilters((current) => ({ ...current, category: match.categorySlug ?? 'all' }));
                setActiveQuery('');
                navigate('search');
              }
            }}
            categories={categories}
            providers={providers}
            services={services}
            renderIcon={renderIcon}
            getCategoryName={localizedCategoryName}
            onCategory={(category) => {
              setFilters((current) => ({ ...current, category: category.slug }));
              setActiveQuery('');
              setQuery('');
              navigate('search');
            }}
            onProvider={openProvider}
            onSeeAll={() => navigate('search')}
            notice={notice}
          />
        )}

        {view === 'search' && (
          <SearchPage
            t={t}
            locale={locale}
            query={query}
            setQuery={setQuery}
            onSearch={submitSearch}
            categories={categories}
            providers={filteredProviders}
            services={services}
            filters={filters}
            setFilters={setFilters}
            sort={sort}
            setSort={setSort}
            compareIds={compareIds}
            onCompare={toggleCompare}
            onProvider={openProvider}
            onReset={resetFilters}
            getCategoryName={localizedCategoryName}
            renderIcon={renderIcon}
          />
        )}

        {view === 'profile' && selectedProvider && (
          <ProfilePage
            t={t}
            locale={locale}
            provider={selectedProvider}
            services={services.filter((service) => service.provider_id === selectedProvider.id)}
            reviews={reviews.filter((review) => review.provider_id === selectedProvider.id)}
            categories={categories}
            onBack={() => navigate('search')}
            onBook={() => setNotice(t('bookNotice'))}
            getCategoryName={localizedCategoryName}
            getServiceTitle={localizedServiceTitle}
            getServiceDescription={localizedServiceDescription}
            getProviderBio={localizedProviderBio}
          />
        )}
      </main>

      {compareIds.length > 0 && !compareOpen && (
        <CompareTray
          t={t}
          providers={compareProviders}
          onCompare={() => setCompareOpen(true)}
          onClear={() => setCompareIds([])}
          onRemove={toggleCompare}
        />
      )}

      {compareOpen && (
        <CompareModal
          t={t}
          providers={compareProviders}
          services={services}
          onClose={() => setCompareOpen(false)}
          onRemove={toggleCompare}
          onProvider={openProvider}
          getCategoryName={localizedCategoryName}
        />
      )}

      {notice && (
        <div className="fixed bottom-5 left-1/2 z-[60] flex w-[calc(100%-32px)] max-w-lg -translate-x-1/2 items-center gap-3 rounded-2xl bg-[#12243e] px-5 py-4 text-sm font-medium text-white shadow-2xl shadow-[#12243e]/20">
          <CircleCheck className="shrink-0 text-[#9fe6cb]" size={19} />
          <span>{notice}</span>
          <button aria-label={t('close')} onClick={() => setNotice('')} className="ml-auto rounded-full p-1 text-white/60 transition hover:bg-white/10 hover:text-white"><X size={17} /></button>
        </div>
      )}
    </div>
  );
}

function Header({ locale, setLocale, view, navigate, mobileMenuOpen, setMobileMenuOpen, onSignIn, onSignUp, accountMenuOpen, setAccountMenuOpen, auth, onNotice, t }: {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  view: View;
  navigate: (view: View) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  onSignIn: () => void;
  onSignUp: () => void;
  accountMenuOpen: boolean;
  setAccountMenuOpen: (open: boolean) => void;
  auth: ReturnType<typeof useAuth>;
  onNotice: (message: string) => void;
  t: (key: TranslationKey) => string;
}) {
  const { session, profile, signOut } = auth;
  const isSignedIn = Boolean(session);

  const handleSignOut = (): void => {
    void signOut().then(() => {
      setAccountMenuOpen(false);
      onNotice(t('authSignedOut'));
    });
  };

  const accountChip = (
    <div className="relative">
      <button
        onClick={() => setAccountMenuOpen(!accountMenuOpen)}
        className="flex items-center gap-2 rounded-full border border-[#dfe6f0] bg-white py-1.5 pl-1.5 pr-3 transition hover:border-[#c2d8fc]"
        aria-haspopup="menu"
        aria-expanded={accountMenuOpen}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#edf4ff] text-[#1959d1]">
          <UserRound size={15} />
        </span>
        <span className="hidden max-w-[110px] truncate text-xs font-extrabold text-[#243752] sm:block">
          {profile?.full_name?.trim() || t('hello')}
        </span>
        <ChevronDown size={13} className="text-[#8190a7]" />
      </button>
      {accountMenuOpen && (
        <>
          <button className="fixed inset-0 z-10 cursor-default" aria-label={t('close')} onClick={() => setAccountMenuOpen(false)} />
          <div role="menu" className="absolute right-0 top-[calc(100%+8px)] z-20 w-56 overflow-hidden rounded-2xl border border-[#e2e9f2] bg-white p-1.5 shadow-2xl shadow-[#12243e]/10">
            <div className="border-b border-[#eef1f5] px-3 pb-2.5 pt-2">
              <p className="truncate text-xs font-extrabold text-[#243752]">{profile?.full_name?.trim() || t('hello')}</p>
              <p className="mt-0.5 truncate text-[11px] text-[#8a98ab]">{session?.user?.email}</p>
            </div>
            <button
              onClick={() => { setAccountMenuOpen(false); navigate('home'); }}
              className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold text-[#40516b] transition hover:bg-[#f4f7fb]"
            >
              <LayoutDashboard size={15} className="text-[#1959d1]" /> {t('dashboard')}
            </button>
            <button
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold text-[#b3424a] transition hover:bg-[#fdf2f2]"
            >
              <LogOut size={15} /> {t('signOut')}
            </button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <header className="relative z-40 border-b border-[#e4eaf2] bg-[#f6f8fb]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <button onClick={() => navigate('home')} className="group flex items-center gap-3 text-left">
          <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#1959d1] text-white shadow-lg shadow-[#1959d1]/20 transition group-hover:-rotate-3"><Home size={20} strokeWidth={2.5} /></span>
          <span>
            <span className="block text-[17px] font-extrabold tracking-[-0.04em] text-[#12243e]">HomeCare<span className="text-[#1959d1]">Hub</span></span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.13em] text-[#8190a7] sm:block">{t('brandTagline')}</span>
          </span>
        </button>

        <nav className="hidden items-center gap-8 lg:flex">
          <button onClick={() => navigate('home')} className={`text-sm font-semibold transition ${view === 'home' ? 'text-[#1959d1]' : 'text-[#728199] hover:text-[#12243e]'}`}>{t('navHome')}</button>
          <button onClick={() => navigate('search')} className={`text-sm font-semibold transition ${view === 'search' ? 'text-[#1959d1]' : 'text-[#728199] hover:text-[#12243e]'}`}>{t('navExplore')}</button>
          <button onClick={() => { navigate('home'); window.setTimeout(() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' }), 80); }} className="text-sm font-semibold text-[#728199] transition hover:text-[#12243e]">{t('navHowItWorks')}</button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1 rounded-full border border-[#dfe6f0] bg-white p-1 sm:flex">
            <Globe2 size={14} className="ml-2 text-[#8190a7]" />
            {(Object.keys(localeLabels) as Locale[]).map((item) => (
              <button key={item} onClick={() => setLocale(item)} className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${locale === item ? 'bg-[#e9f1ff] text-[#1959d1]' : 'text-[#8190a7] hover:text-[#12243e]'}`}>{localeLabels[item]}</button>
            ))}
          </div>
          {isSignedIn ? accountChip : (
            <button onClick={onSignIn} className="hidden rounded-full px-3 py-2 text-sm font-bold text-[#40516b] transition hover:bg-white hover:text-[#1959d1] sm:block">{t('signIn')}</button>
          )}
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="rounded-xl border border-[#dfe6f0] bg-white p-2.5 text-[#40516b] lg:hidden" aria-label="Menu">{mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}</button>
          {isSignedIn
            ? <button onClick={() => { setMobileMenuOpen(false); setAccountMenuOpen(!accountMenuOpen); }} className="hidden rounded-full bg-[#1959d1] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#1959d1]/20 transition hover:bg-[#1248b0] sm:block">{t('dashboard')}</button>
            : <button onClick={onSignUp} className="hidden rounded-full bg-[#1959d1] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#1959d1]/20 transition hover:bg-[#1248b0] sm:block">{t('getStarted')}</button>}
        </div>
      </div>
      {mobileMenuOpen && (
        <div className="border-t border-[#e4eaf2] bg-white px-5 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            <button onClick={() => navigate('home')} className="rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#40516b] hover:bg-[#f4f7fb]">{t('navHome')}</button>
            <button onClick={() => navigate('search')} className="rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#40516b] hover:bg-[#f4f7fb]">{t('navExplore')}</button>
            <button onClick={() => { navigate('home'); window.setTimeout(() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' }), 80); }} className="rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#40516b] hover:bg-[#f4f7fb]">{t('navHowItWorks')}</button>
            <div className="mt-2 flex items-center gap-2 border-t border-[#edf0f5] pt-3">
              {isSignedIn ? (
                <>
                  <span className="min-w-0 flex-1 truncate px-3 text-xs font-extrabold text-[#243752]">{profile?.full_name?.trim() || session?.user?.email}</span>
                  <button onClick={handleSignOut} className="rounded-xl px-3 py-2 text-xs font-extrabold text-[#b3424a] hover:bg-[#fdf2f2]">{t('signOut')}</button>
                </>
              ) : (
                <>
                  <button onClick={() => { setMobileMenuOpen(false); onSignIn(); }} className="flex-1 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold text-[#40516b] hover:bg-[#f4f7fb]">{t('signIn')}</button>
                  <button onClick={() => { setMobileMenuOpen(false); onSignUp(); }} className="flex-1 rounded-xl bg-[#1959d1] px-3 py-2.5 text-center text-xs font-extrabold text-white hover:bg-[#1248b0]">{t('getStarted')}</button>
                </>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2 border-t border-[#edf0f5] pt-3">
              <Globe2 size={15} className="text-[#8190a7]" />
              {(Object.keys(localeLabels) as Locale[]).map((item) => <button key={item} onClick={() => setLocale(item)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${locale === item ? 'bg-[#e9f1ff] text-[#1959d1]' : 'text-[#8190a7]'}`}>{localeLabels[item]}</button>)}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function HomePage({ t, locale, query, setQuery, onSearch, searchMatches, onMatch, categories, providers, services, renderIcon, getCategoryName, onCategory, onProvider, onSeeAll, notice }: {
  t: (key: TranslationKey) => string;
  locale: Locale;
  query: string;
  setQuery: (value: string) => void;
  onSearch: (value?: string) => void;
  searchMatches: SearchMatch[];
  onMatch: (match: SearchMatch) => void;
  categories: Category[];
  providers: Provider[];
  services: Service[];
  renderIcon: (name: string, props?: IconProps) => ReactNode;
  getCategoryName: (category: Category) => string;
  onCategory: (category: Category) => void;
  onProvider: (provider: Provider) => void;
  onSeeAll: () => void;
  notice: string;
}) {
  const categoryLabels = categories.slice(0, 7);
  const featured = providers.slice(0, 4);

  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pb-14 pt-10 lg:px-8 lg:pb-24 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#cfe0fb] bg-[#eef5ff] px-3.5 py-2 text-xs font-bold text-[#1959d1]"><span className="h-1.5 w-1.5 rounded-full bg-[#31b58b] shadow-[0_0_0_4px_rgba(49,181,139,0.12)]" />{t('heroEyebrow')}</div>
            <h1 className="max-w-2xl text-[clamp(2.7rem,6vw,5.2rem)] font-extrabold leading-[0.99] tracking-[-0.065em] text-[#12243e]">{t('heroTitle')}</h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-[#6f7f96] lg:text-lg">{t('heroBody')}</p>
            <div className="relative mt-9 max-w-2xl">
              <form onSubmit={(event) => { event.preventDefault(); onSearch(); }} className="flex items-center gap-3 rounded-[20px] border border-[#dce5f0] bg-white p-2 shadow-[0_16px_45px_rgba(44,80,130,0.10)] focus-within:border-[#8eb4f5] focus-within:ring-4 focus-within:ring-[#1959d1]/10">
                <Search className="ml-3 shrink-0 text-[#8b99ad]" size={20} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-sm font-medium text-[#12243e] outline-none placeholder:text-[#9ba8ba]" placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} />
                <button type="submit" className="rounded-[14px] bg-[#1959d1] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#1959d1]/20 transition hover:bg-[#1248b0]">{t('search')}</button>
              </form>
              <div className="mt-3 flex items-center gap-2 px-2 text-xs font-medium text-[#94a1b3]"><Search size={13} /> {t('searchHint')}</div>
              {query.trim() && searchMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-[72px] z-20 overflow-hidden rounded-2xl border border-[#dce5f0] bg-white p-2 shadow-2xl shadow-[#12243e]/10">
                  {searchMatches.map((match, index) => <button key={`${match.type}-${match.label}-${index}`} onClick={() => onMatch(match)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-[#f3f7fd]"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf4ff] text-[#1959d1]">{match.type === 'provider' ? <UsersRound size={15} /> : match.type === 'service' ? <Wrench size={15} /> : <Sparkles size={15} />}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-[#243752]">{match.label}</span><span className="block truncate text-xs text-[#91a0b4]">{match.detail}</span></span><ChevronRight size={15} className="text-[#aab6c6]" /></button>)}
                </div>
              )}
            </div>
            <div className="mt-9 flex flex-wrap gap-7 text-sm">
              <div><p className="font-extrabold text-[#12243e]">2,400+</p><p className="mt-1 text-[#8b99ad]">{locale === 'ru' ? 'проверенных мастеров' : locale === 'kk' ? 'тексерілген шебер' : 'verified providers'}</p></div>
              <div className="h-10 w-px bg-[#dfe6ef]" /><div><p className="font-extrabold text-[#12243e]">4.9 / 5</p><p className="mt-1 text-[#8b99ad]">{locale === 'ru' ? 'средний рейтинг' : locale === 'kk' ? 'орташа рейтинг' : 'average rating'}</p></div>
              <div className="h-10 w-px bg-[#dfe6ef]" /><div><p className="font-extrabold text-[#12243e]">24 / 7</p><p className="mt-1 text-[#8b99ad]">{locale === 'ru' ? 'поддержка' : locale === 'kk' ? 'қолдау' : 'support'}</p></div>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[550px] lg:ml-auto">
            <div className="absolute -right-4 -top-8 h-32 w-32 rounded-full bg-[#cfe7dc] blur-3xl" /><div className="absolute -bottom-10 -left-7 h-40 w-40 rounded-full bg-[#d9e7ff] blur-3xl" />
            <div className="relative overflow-hidden rounded-[30px] bg-[#17345d] p-3 shadow-2xl shadow-[#17345d]/20">
              <div className="relative h-[390px] overflow-hidden rounded-[23px] bg-[#cfddeb] sm:h-[490px]">
                <img src="https://images.pexels.com/photos/32497161/pexels-photo-32497161.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Technician working on home maintenance" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#102b4e]/85 via-transparent to-transparent" />
                <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-white/90 px-3 py-2 text-xs font-bold text-[#24517f] shadow-lg backdrop-blur"><ShieldCheck size={14} className="text-[#27a67d]" /> {t('verified')}</div>
                <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-[#17345d]/80 p-4 text-white backdrop-blur-md"><div className="flex items-center justify-between"><div><p className="text-xs font-medium text-white/65">{t('popular')}</p><p className="mt-1 text-lg font-extrabold">{locale === 'ru' ? 'Умный ремонт дома' : locale === 'kk' ? 'Үйді ақылды жөндеу' : 'Thoughtful home repairs'}</p></div><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f0b66f] text-[#17345d]"><ArrowUpRight size={19} /></span></div><div className="mt-4 flex items-center gap-2 text-xs text-white/70"><Clock3 size={14} /> {locale === 'ru' ? 'Забронируйте на сегодня' : locale === 'kk' ? 'Бүгін брондаңыз' : 'Book for today'}<span className="ml-auto font-bold text-[#f6c787]">4.9 <Star size={12} className="mb-0.5 inline fill-current" /></span></div></div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-4 flex items-center gap-3 rounded-2xl border border-white bg-white px-4 py-3 shadow-xl shadow-[#12243e]/10 sm:-left-8"><div className="flex -space-x-2">{providers.slice(0, 3).map((provider) => <img key={provider.id} src={provider.photo_url} alt={provider.name} className="h-8 w-8 rounded-full border-2 border-white object-cover" />)}</div><div><p className="text-xs font-extrabold text-[#12243e]">{locale === 'ru' ? 'Мастера рядом' : locale === 'kk' ? 'Жаныңыздағы шеберлер' : 'Professionals nearby'}</p><p className="mt-0.5 text-[11px] text-[#8b99ad]">{locale === 'ru' ? 'Готовы помочь' : locale === 'kk' ? 'Көмекке дайын' : 'Ready to help'}</p></div></div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e6ebf2] bg-white/70 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="section-eyebrow">{t('categoriesEyebrow')}</p><h2 className="section-title mt-3">{t('categoriesTitle')}</h2></div><p className="max-w-sm text-sm leading-6 text-[#8290a4] sm:text-right">{t('categoriesBody')}</p></div>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">{categoryLabels.map((category, index) => <button key={category.id} onClick={() => onCategory(category)} className={`group rounded-2xl border p-4 text-left transition hover:-translate-y-1 hover:border-[#c2d8fc] hover:bg-[#f4f8ff] hover:shadow-xl hover:shadow-[#1959d1]/8 ${index === 0 ? 'border-[#d1e1fa] bg-[#edf4ff]' : 'border-[#e7ecf3] bg-white'}`}><span className={`mb-7 flex h-10 w-10 items-center justify-center rounded-xl ${index === 0 ? 'bg-[#1959d1] text-white' : 'bg-[#f1f5fa] text-[#58708f] group-hover:bg-[#dceaff] group-hover:text-[#1959d1]'}`}>{renderIcon(category.icon_name, { size: 19 })}</span><span className="block text-sm font-extrabold leading-5 text-[#253957]">{getCategoryName(category)}</span><span className="mt-2 flex items-center gap-1 text-[11px] font-bold text-[#9aa7b8] group-hover:text-[#1959d1]">{index === 0 ? t('popular') : `${Math.max(8, 24 - index * 2)} ${locale === 'ru' ? 'услуг' : locale === 'kk' ? 'қызмет' : 'services'}`} <ChevronRight size={12} /></span></button>)}</div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20"><div><p className="section-eyebrow">{t('howEyebrow')}</p><h2 className="section-title mt-3 max-w-md">{t('howTitle')}</h2><p className="mt-5 max-w-md text-sm leading-6 text-[#8290a4]">{t('howBody')}</p><button onClick={onSeeAll} className="mt-8 inline-flex items-center gap-2 text-sm font-extrabold text-[#1959d1]">{t('exploreTitle')} <ArrowUpRight size={16} /></button></div><div className="grid gap-3 sm:grid-cols-3">{[[Search, t('stepOneTitle'), t('stepOneBody'), '01'], [HeartHandshake, t('stepTwoTitle'), t('stepTwoBody'), '02'], [CalendarDays, t('stepThreeTitle'), t('stepThreeBody'), '03']].map(([Icon, title, body, number]) => { const StepIcon = Icon as ComponentType<IconProps>; return <div key={number as string} className="group rounded-2xl border border-[#e5ebf3] bg-white p-6 transition hover:-translate-y-1 hover:border-[#cfe0fb] hover:shadow-xl hover:shadow-[#12243e]/5"><div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf4ff] text-[#1959d1]"><StepIcon size={20} /></span><span className="text-xs font-extrabold text-[#b8c3d2]">{number as string}</span></div><h3 className="mt-12 text-base font-extrabold text-[#253957]">{title as string}</h3><p className="mt-3 text-sm leading-6 text-[#8593a6]">{body as string}</p></div>; })}</div></div></section>

      <section className="bg-[#edf3fb] py-16 lg:py-20"><div className="mx-auto max-w-7xl px-5 lg:px-8"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="section-eyebrow">{t('topRatedEyebrow')}</p><h2 className="section-title mt-3">{t('topRatedTitle')}</h2></div><button onClick={onSeeAll} className="inline-flex items-center gap-2 text-sm font-extrabold text-[#1959d1]">{t('seeAll')} <ArrowUpRight size={16} /></button></div><div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.map((provider) => <ProviderCard key={provider.id} provider={provider} t={t} services={services} onClick={() => onProvider(provider)} compact />)}</div></div></section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><div className="overflow-hidden rounded-[28px] bg-[#1959d1] px-6 py-10 text-white shadow-2xl shadow-[#1959d1]/15 sm:px-12 lg:flex lg:items-center lg:justify-between lg:px-16"><div className="relative z-10"><p className="text-sm font-bold text-[#b9d1ff]">{t('liveCatalog')}</p><h2 className="mt-3 max-w-lg text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">{locale === 'ru' ? 'Домашние дела не должны ждать.' : locale === 'kk' ? 'Үй жұмысы күтіп тұрмауы керек.' : 'Your to-do list should not have to wait.'}</h2></div><button onClick={onSeeAll} className="relative z-10 mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#1959d1] transition hover:bg-[#eaf2ff] lg:mt-0">{t('getStarted')} <ArrowUpRight size={16} /></button><div className="absolute -mr-16 -mt-8 hidden h-64 w-64 rounded-full border-[32px] border-white/10 lg:block" /></div></section>
      {notice && <span className="sr-only">{notice}</span>}
    </>
  );
}

function ProviderCard({ provider, t, services, onClick, compact = false }: { provider: Provider; t: (key: TranslationKey) => string; services: Service[]; onClick: () => void; compact?: boolean }) {
  const price = getMinimumPrice(provider.id, services);
  return <article className={`group overflow-hidden rounded-2xl border border-[#e2e9f2] bg-white transition hover:-translate-y-1 hover:border-[#c6dafa] hover:shadow-2xl hover:shadow-[#16355d]/8 ${compact ? '' : 'flex flex-col'}`}><button onClick={onClick} className="relative block w-full text-left"><div className={`relative overflow-hidden bg-[#dbe5f1] ${compact ? 'h-52' : 'h-60'}`}><img src={provider.photo_url} alt={provider.name} className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-[#112b4e]/45 to-transparent opacity-70" /><div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1.5 text-[10px] font-extrabold text-[#3d5472] backdrop-blur">{provider.is_verified && <ShieldCheck size={12} className="text-[#28a67d]" />}{provider.is_verified ? t('verified') : t('popular')}</div><div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-[#12243e]/75 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur"><Star size={12} className="fill-[#f3b55f] text-[#f3b55f]" /> {provider.rating_avg.toFixed(1)} <span className="font-medium text-white/65">({provider.review_count})</span></div></div></button><div className="p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-extrabold tracking-[-0.02em] text-[#243752]">{provider.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-[#8a98ab]"><MapPin size={12} /> {provider.location}</p></div><span className="mt-0.5 rounded-lg bg-[#f4f7fb] p-2 text-[#8190a7]"><ArrowUpRight size={15} /></span></div><div className="mt-4 flex items-end justify-between border-t border-[#eef1f5] pt-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[#a1adbc]">{t('from')}</p><p className="mt-0.5 text-sm font-extrabold text-[#243752]">{formatPrice(price)} <span className="text-xs font-medium text-[#8a98ab]">{t('perVisit')}</span></p></div><button onClick={onClick} className="text-xs font-extrabold text-[#1959d1] transition group-hover:translate-x-0.5">{t('viewProfile')}</button></div></div></article>;
}

function SearchPage({ t, locale, query, setQuery, onSearch, categories, providers, services, filters, setFilters, sort, setSort, compareIds, onCompare, onProvider, onReset, getCategoryName, renderIcon }: {
  t: (key: TranslationKey) => string;
  locale: Locale;
  query: string;
  setQuery: (value: string) => void;
  onSearch: (value?: string) => void;
  categories: Category[];
  providers: Provider[];
  services: Service[];
  filters: FilterState;
  setFilters: (filters: FilterState) => void;
  sort: SortOption;
  setSort: (sort: SortOption) => void;
  compareIds: string[];
  onCompare: (id: string) => void;
  onProvider: (provider: Provider) => void;
  onReset: () => void;
  getCategoryName: (category: Category) => string;
  renderIcon: (name: string, props?: IconProps) => ReactNode;
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const updateFilter = (key: keyof FilterState, value: string): void => setFilters({ ...filters, [key]: value });

  return <section className="mx-auto max-w-7xl px-5 pb-28 pt-10 lg:px-8 lg:pt-14"><div className="max-w-3xl"><div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#8b99ad]"><button onClick={onReset} className="transition hover:text-[#1959d1]">{t('home')}</button><ChevronRight size={14} /><span className="text-[#243752]">{t('navExplore')}</span></div><h1 className="text-4xl font-extrabold tracking-[-0.055em] text-[#12243e] sm:text-5xl">{t('exploreTitle')}</h1><p className="mt-4 text-base leading-7 text-[#8290a4]">{t('exploreBody')}</p></div><form onSubmit={(event) => { event.preventDefault(); onSearch(); }} className="mt-8 flex max-w-3xl items-center gap-3 rounded-2xl border border-[#dce5f0] bg-white p-2 shadow-sm focus-within:border-[#8eb4f5] focus-within:ring-4 focus-within:ring-[#1959d1]/10"><Search className="ml-3 text-[#8b99ad]" size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-sm font-medium outline-none placeholder:text-[#9ba8ba]" placeholder={t('searchPlaceholder')} /><button className="rounded-xl bg-[#1959d1] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1248b0]">{t('search')}</button></form>
    <div className="mt-10 flex items-center justify-between border-b border-[#e3e9f1] pb-4"><p className="text-sm font-bold text-[#243752]"><span className="text-[#1959d1]">{providers.length}</span> {providers.length === 1 ? t('result') : t('results')}</p><button onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)} className="inline-flex items-center gap-2 rounded-xl border border-[#dfe6f0] bg-white px-3 py-2 text-xs font-bold text-[#53647d] lg:hidden"><SlidersHorizontal size={14} /> {t('filters')}</button></div>
    <div className="mt-6 grid gap-8 lg:grid-cols-[220px_1fr]"><aside className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block`}><FilterPanel t={t} categories={categories} filters={filters} updateFilter={updateFilter} onReset={onReset} getCategoryName={getCategoryName} renderIcon={renderIcon} /></aside><div><div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2">{filters.category !== 'all' && <FilterPill label={getCategoryName(categories.find((category) => category.slug === filters.category) ?? categories[0])} onClear={() => updateFilter('category', 'all')} />}{filters.rating !== 'all' && <FilterPill label={filters.rating === 'fourFive' ? t('fourFivePlus') : t('fourPlus')} onClear={() => updateFilter('rating', 'all')} />}{filters.availability !== 'all' && <FilterPill label={filters.availability === 'today' ? t('today') : t('thisWeek')} onClear={() => updateFilter('availability', 'all')} />}</div><label className="flex items-center gap-2 self-end text-xs font-bold text-[#8190a7]"><ArrowUpDown size={14} /><span className="hidden sm:inline">{t('sortBy')}</span><select value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="rounded-lg border border-[#dfe6f0] bg-white px-2 py-2 text-xs font-bold text-[#40516b] outline-none"><option value="recommended">{t('recommended')}</option><option value="rating">{t('highestRated')}</option><option value="price">{t('lowestPrice')}</option><option value="response">{t('shortestResponse')}</option></select></label></div>{providers.length > 0 ? <div className="grid gap-4 sm:grid-cols-2">{providers.map((provider) => <SearchProviderCard key={provider.id} provider={provider} t={t} services={services} isCompared={compareIds.includes(provider.id)} onCompare={() => onCompare(provider.id)} onClick={() => onProvider(provider)} />)}</div> : <div className="rounded-2xl border border-dashed border-[#cbd7e6] bg-white px-6 py-16 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4ff] text-[#1959d1]"><Search size={21} /></span><h3 className="mt-5 font-extrabold text-[#243752]">{t('noResults')}</h3><button onClick={onReset} className="mt-4 text-sm font-extrabold text-[#1959d1]">{t('resetFilters')}</button></div>}</div></div></section>;
}

function FilterPanel({ t, categories, filters, updateFilter, onReset, getCategoryName, renderIcon }: { t: (key: TranslationKey) => string; categories: Category[]; filters: FilterState; updateFilter: (key: keyof FilterState, value: string) => void; onReset: () => void; getCategoryName: (category: Category) => string; renderIcon: (name: string, props?: IconProps) => ReactNode }) {
  const categoryOptions: { value: string; label: string; icon?: string }[] = [{ value: 'all', label: t('allCategories') }, ...categories.map((category) => ({ value: category.slug, label: getCategoryName(category), icon: category.icon_name }))];
  return <div className="rounded-2xl border border-[#e2e9f2] bg-white p-4"><div className="flex items-center justify-between"><p className="flex items-center gap-2 text-sm font-extrabold text-[#243752]"><SlidersHorizontal size={15} className="text-[#1959d1]" /> {t('filters')}</p><button onClick={onReset} className="text-[11px] font-bold text-[#9aa7b8] hover:text-[#1959d1]">{t('clear')}</button></div><FilterGroup label={t('category')}><div className="space-y-1">{categoryOptions.map((item) => <button key={item.value} onClick={() => updateFilter('category', item.value)} className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${filters.category === item.value ? 'bg-[#edf4ff] text-[#1959d1]' : 'text-[#6f7f96] hover:bg-[#f5f7fa]'}`}>{item.icon && renderIcon(item.icon, { size: 13 })}{item.label}{filters.category === item.value && <Check size={13} className="ml-auto" />}</button>)}</div></FilterGroup><FilterGroup label={t('price')}><FilterSelect value={filters.price} onChange={(value) => updateFilter('price', value)} options={[['all', t('anyPrice')], ['underTen', t('underTen')], ['tenToTwenty', t('tenToTwenty')], ['overTwenty', t('overTwenty')]]} /></FilterGroup><FilterGroup label={t('minimumRating')}><FilterSelect value={filters.rating} onChange={(value) => updateFilter('rating', value)} options={[['all', t('anyRating')], ['four', t('fourPlus')], ['fourFive', t('fourFivePlus')]]} /></FilterGroup><FilterGroup label={t('availability')}><FilterSelect value={filters.availability} onChange={(value) => updateFilter('availability', value)} options={[['all', t('anyAvailability')], ['today', t('today')], ['week', t('thisWeek')]]} /></FilterGroup></div>;
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) { return <div className="mt-5 border-t border-[#eef1f5] pt-4 first:mt-4 first:border-0 first:pt-0"><p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#99a6b7]">{label}</p>{children}</div>; }
function FilterSelect({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: [string, string][] }) { return <div className="relative"><select value={value} onChange={(event) => onChange(event.target.value)} className="w-full appearance-none rounded-lg border border-[#e3e9f1] bg-[#fbfcfe] px-3 py-2.5 text-xs font-semibold text-[#53647d] outline-none focus:border-[#9bbcf1]">{options.map(([optionValue, label]) => <option key={optionValue} value={optionValue}>{label}</option>)}</select><ChevronDown size={13} className="pointer-events-none absolute right-3 top-3 text-[#9aa7b8]" /></div>; }
function FilterPill({ label, onClear }: { label: string; onClear: () => void }) { return <span className="inline-flex items-center gap-2 rounded-full bg-[#edf4ff] px-3 py-1.5 text-[11px] font-bold text-[#1959d1]">{label}<button onClick={onClear} aria-label="Remove filter"><X size={12} /></button></span>; }

function SearchProviderCard({ provider, t, services, isCompared, onCompare, onClick }: { provider: Provider; t: (key: TranslationKey) => string; services: Service[]; isCompared: boolean; onCompare: () => void; onClick: () => void }) {
  return <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e2e9f2] bg-white transition hover:-translate-y-1 hover:border-[#c6dafa] hover:shadow-2xl hover:shadow-[#16355d]/8"><div className="flex gap-4 p-4"><button onClick={onClick} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-[#dbe5f1] sm:h-32 sm:w-28"><img src={provider.photo_url} alt={provider.name} className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105" /><span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-[#12243e]/80 px-2 py-1 text-[10px] font-bold text-white"><Star size={10} className="fill-[#f3b55f] text-[#f3b55f]" />{provider.rating_avg.toFixed(1)}</span></button><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><button onClick={onClick} className="text-left"><h3 className="font-extrabold tracking-[-0.02em] text-[#243752]">{provider.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-[#8a98ab]"><MapPin size={12} />{provider.location}</p></button>{provider.is_verified && <ShieldCheck size={17} className="shrink-0 text-[#2ca981]" />}</div><p className="mt-3 line-clamp-2 text-xs leading-5 text-[#7d8ca0]">{provider.bio_en}</p><div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#8493a6]"><Clock3 size={13} className="text-[#1959d1]" />{provider.response_time}</div></div></div><div className="mt-auto flex items-center justify-between border-t border-[#eef1f5] px-4 py-3"><p className="text-xs text-[#8a98ab]"><span className="font-extrabold text-[#243752]">{t('from')} {formatPrice(getMinimumPrice(provider.id, services))}</span> {t('perVisit')}</p><div className="flex items-center gap-2"><button onClick={onCompare} className={`rounded-lg px-2.5 py-2 text-[11px] font-extrabold transition ${isCompared ? 'bg-[#dff5ec] text-[#208762]' : 'bg-[#f3f6fa] text-[#6f7f96] hover:bg-[#edf4ff] hover:text-[#1959d1]'}`}>{isCompared ? <Check size={13} className="mr-1 inline" /> : null}{t('compare')}</button><button onClick={onClick} className="rounded-lg bg-[#1959d1] px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-[#1248b0]">{t('viewProfile')}</button></div></div></article>;
}

function ProfilePage({ t, locale, provider, services, reviews, categories, onBack, onBook, getCategoryName, getServiceTitle, getServiceDescription, getProviderBio }: { t: (key: TranslationKey) => string; locale: Locale; provider: Provider; services: Service[]; reviews: Review[]; categories: Category[]; onBack: () => void; onBook: () => void; getCategoryName: (category: Category) => string; getServiceTitle: (service: Service) => string; getServiceDescription: (service: Service) => string; getProviderBio: (provider: Provider) => string }) {
  return <section className="mx-auto max-w-7xl px-5 pb-28 pt-8 lg:px-8 lg:pt-12"><button onClick={onBack} className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-[#718198] transition hover:text-[#1959d1]"><ArrowLeft size={16} /> {t('backToResults')}</button><div className="overflow-hidden rounded-[28px] border border-[#e0e8f1] bg-white shadow-sm"><div className="h-40 bg-[#17345d] sm:h-52"><div className="h-full bg-[radial-gradient(circle_at_80%_10%,rgba(133,193,255,0.4),transparent_34%),linear-gradient(120deg,#15335c,#1959d1)]" /></div><div className="px-5 pb-7 sm:px-9 lg:px-12"><div className="-mt-16 flex flex-col gap-5 sm:-mt-20 sm:flex-row sm:items-end sm:justify-between"><div className="flex flex-col gap-4 sm:flex-row sm:items-end"><div className="h-32 w-32 overflow-hidden rounded-[25px] border-4 border-white bg-[#dbe5f1] shadow-xl sm:h-40 sm:w-40"><img src={provider.photo_url} alt={provider.name} className="h-full w-full object-cover object-top" /></div><div className="pb-1"><div className="flex flex-wrap items-center gap-2"><h1 className="text-3xl font-extrabold tracking-[-0.05em] text-[#12243e]">{provider.name}</h1>{provider.is_verified && <span className="flex items-center gap-1 rounded-full bg-[#e5f7f0] px-2.5 py-1 text-[10px] font-extrabold text-[#208762]"><ShieldCheck size={12} /> {t('verified')}</span>}</div><p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#8190a7]"><MapPin size={14} /> {provider.location}</p></div></div><button onClick={onBook} className="rounded-xl bg-[#1959d1] px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-[#1959d1]/20 transition hover:bg-[#1248b0]">{t('bookNow')} <ArrowUpRight className="ml-1 inline" size={16} /></button></div><div className="mt-8 grid grid-cols-2 gap-3 border-t border-[#edf0f4] pt-6 sm:grid-cols-4"><ProfileStat label={t('rating')} value={`${provider.rating_avg.toFixed(1)} / 5`} icon={<Star size={15} className="fill-[#f3b55f] text-[#f3b55f]" />} /><ProfileStat label={t('reviews')} value={`${provider.review_count}`} icon={<HeartHandshake size={15} />} /><ProfileStat label={t('response')} value={provider.response_time.replace('Usually replies in ', '')} icon={<Clock3 size={15} />} /><ProfileStat label={t('available')} value={provider.availability.replace('Available ', '')} icon={<CalendarDays size={15} />} /></div></div></div>
  <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.75fr]"><div className="space-y-8"><section className="rounded-2xl border border-[#e2e9f2] bg-white p-6 sm:p-8"><p className="section-eyebrow">{t('aboutProvider')}</p><p className="mt-4 max-w-2xl text-sm leading-7 text-[#718198]">{getProviderBio(provider)}</p></section><section><div className="flex items-end justify-between"><div><p className="section-eyebrow">{t('servicesOffered')}</p><h2 className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#12243e]">{services.length} {locale === 'ru' ? 'услуг' : locale === 'kk' ? 'қызмет' : 'services'}</h2></div></div><div className="mt-5 space-y-3">{services.map((service) => { const category = categories.find((item) => item.id === service.category_id); return <div key={service.id} className="flex flex-col gap-4 rounded-2xl border border-[#e2e9f2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf4ff] text-[#1959d1]"><Wrench size={19} /></span><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-extrabold text-[#243752]">{getServiceTitle(service)}</h3>{category && <span className="rounded-full bg-[#f4f7fb] px-2 py-1 text-[10px] font-bold text-[#8493a6]">{getCategoryName(category)}</span>}</div><p className="mt-1.5 text-xs leading-5 text-[#8391a4]">{getServiceDescription(service)}</p><p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-[#9aa7b8]"><Clock3 size={12} /> {service.duration_minutes} {t('minutes')}</p></div></div><div className="flex shrink-0 items-center justify-between gap-4 sm:block sm:text-right"><p className="text-base font-extrabold text-[#243752]">{formatPrice(service.price)} <span className="text-[10px] font-semibold text-[#9aa7b8]">{t('perVisit')}</span></p><button onClick={onBook} className="mt-1 text-xs font-extrabold text-[#1959d1]">{t('bookNow')}</button></div></div>; })}</div></section></div><aside className="h-fit rounded-2xl border border-[#e2e9f2] bg-white p-6 sm:p-8"><div className="flex items-center justify-between"><div><p className="section-eyebrow">{t('customerReviews')}</p><div className="mt-2 flex items-center gap-2"><span className="text-3xl font-extrabold tracking-[-0.05em] text-[#12243e]">{provider.rating_avg.toFixed(1)}</span><div><div className="flex gap-0.5 text-[#f3b55f]">{[1, 2, 3, 4, 5].map((star) => <Star key={star} size={13} className="fill-current" />)}</div><p className="mt-1 text-[11px] font-medium text-[#94a1b3]">{provider.review_count} {t('reviews')}</p></div></div></div><CircleCheck size={23} className="text-[#2ca981]" /></div><div className="mt-6 space-y-5">{reviews.length > 0 ? reviews.slice(0, 4).map((review) => <div key={review.id} className="border-t border-[#edf0f4] pt-5"><div className="flex items-center justify-between"><p className="text-xs font-extrabold text-[#40516b]">{review.reviewer_name}</p><span className="flex items-center gap-1 text-[11px] font-bold text-[#f0aa45]"><Star size={11} className="fill-current" /> {review.rating}.0</span></div><p className="mt-2 text-xs leading-5 text-[#7d8ca0]">{review[`comment_${locale}`]}</p><p className="mt-2 text-[10px] font-semibold text-[#a4afbd]">{formatReviewDate(review.created_at, locale)}</p></div>) : <p className="border-t border-[#edf0f4] pt-5 text-sm text-[#8190a7]">{t('noReviews')}</p>}</div></aside></div></section>;
}

function ProfileStat({ label, value, icon }: { label: string; value: string; icon: ReactNode }) { return <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f2f6fb] text-[#1959d1]">{icon}</span><div className="min-w-0"><p className="truncate text-xs font-extrabold text-[#314562]">{value}</p><p className="mt-1 truncate text-[10px] font-semibold text-[#9aa7b8]">{label}</p></div></div>; }

function CompareTray({ t, providers, onCompare, onClear, onRemove }: { t: (key: TranslationKey) => string; providers: Provider[]; onCompare: () => void; onClear: () => void; onRemove: (id: string) => void }) { return <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-24px)] max-w-2xl -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#d6e3f7] bg-white/95 p-3 shadow-2xl shadow-[#12243e]/15 backdrop-blur-xl"><div className="hidden items-center gap-2 sm:flex">{providers.map((provider) => <button key={provider.id} onClick={() => onRemove(provider.id)} className="group relative"><img src={provider.photo_url} alt={provider.name} className="h-10 w-10 rounded-xl object-cover" /><span className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-[#12243e] text-white group-hover:flex"><X size={10} /></span></button>)}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-[#243752]">{t('compareProviders')}</p><p className="text-[11px] text-[#8c9aae]">{providers.length} {t('compareSelected')}</p></div><button onClick={onClear} className="hidden px-2 text-xs font-bold text-[#8c9aae] hover:text-[#1959d1] sm:block">{t('clear')}</button><button disabled={providers.length < 2} onClick={onCompare} className="rounded-xl bg-[#1959d1] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1248b0] disabled:cursor-not-allowed disabled:bg-[#c4d2e7]">{t('compareNow')}</button></div>; }

function CompareModal({ t, providers, services, onClose, onRemove, onProvider, getCategoryName }: { t: (key: TranslationKey) => string; providers: Provider[]; services: Service[]; onClose: () => void; onRemove: (id: string) => void; onProvider: (provider: Provider) => void; getCategoryName: (category: Category) => string }) { return <div className="fixed inset-0 z-50 overflow-y-auto bg-[#12243e]/55 p-4 backdrop-blur-sm sm:p-8"><div className="mx-auto max-w-4xl rounded-[26px] bg-[#f7f9fc] p-4 shadow-2xl sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="section-eyebrow">{t('compare')}</p><h2 className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#12243e]">{t('compareProviders')}</h2></div><button onClick={onClose} className="rounded-xl border border-[#e0e7f0] bg-white p-2 text-[#8190a7] hover:text-[#12243e]"><X size={18} /></button></div>{providers.length < 2 ? <div className="py-16 text-center"><p className="font-bold text-[#243752]">{t('compareEmpty')}</p><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#8190a7]">{t('compareEmptyBody')}</p></div> : <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{providers.map((provider, index) => { const providerServices = services.filter((service) => service.provider_id === provider.id); const topService = providerServices[0]; return <div key={provider.id} className="overflow-hidden rounded-2xl border border-[#e1e8f1] bg-white"><div className="relative h-36"><img src={provider.photo_url} alt={provider.name} className="h-full w-full object-cover object-top" /><span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${index === 0 ? 'bg-[#f2bf78] text-[#5f411b]' : 'bg-white/90 text-[#435775]'}`}>{index === 0 ? t('bestMatch') : `0${index + 1}`}</span><button onClick={() => onRemove(provider.id)} className="absolute right-3 top-3 rounded-full bg-[#12243e]/70 p-1.5 text-white"><X size={13} /></button></div><div className="p-4"><h3 className="font-extrabold text-[#243752]">{provider.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-[#8a98ab]"><MapPin size={12} />{provider.location}</p><div className="mt-5 space-y-3 border-t border-[#edf0f4] pt-4"><div className="flex justify-between text-xs"><span className="text-[#8a98ab]">{t('rating')}</span><span className="flex items-center gap-1 font-extrabold text-[#243752]"><Star size={12} className="fill-[#f3b55f] text-[#f3b55f]" />{provider.rating_avg.toFixed(1)}</span></div><div className="flex justify-between text-xs"><span className="text-[#8a98ab]">{t('from')}</span><span className="font-extrabold text-[#243752]">{formatPrice(getMinimumPrice(provider.id, services))}</span></div><div className="flex justify-between text-xs"><span className="text-[#8a98ab]">{t('response')}</span><span className="max-w-[110px] text-right font-extrabold text-[#243752]">{provider.response_time.replace('Usually replies in ', '')}</span></div></div><button onClick={() => onProvider(provider)} className="mt-5 w-full rounded-xl bg-[#edf4ff] py-2.5 text-xs font-extrabold text-[#1959d1] hover:bg-[#dfeaff]">{t('viewProfile')}</button>{topService && <p className="mt-3 truncate text-[10px] font-semibold text-[#a0acba]">{getCategoryName({ id: topService.category_id, slug: '', name_en: '', name_ru: '', name_kk: '', icon_name: '' })}</p>}</div></div>; })}</div>}</div></div>; }

function getMinimumPrice(providerId: string, services: Service[]): number { const prices = services.filter((service) => service.provider_id === providerId).map((service) => service.price); return prices.length ? Math.min(...prices) : 0; }
function formatPrice(value: number): string { return `${Math.round(value).toLocaleString('ru-RU')} ₸`; }
function formatReviewDate(value: string, locale: Locale): string { const date = new Date(value); return date.toLocaleDateString(locale === 'en' ? 'en-US' : locale === 'ru' ? 'ru-RU' : 'kk-KZ', { month: 'short', day: 'numeric' }); }

export default App;
