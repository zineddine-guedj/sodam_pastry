/* The window.* objects the scripts use to talk to each other. */

interface SodamConstantsApi {
  readonly storagePrefix: string;
  readonly events: { readonly dataChanged: 'sodam:data-changed' };
  readonly keys: Readonly<Record<
    'creations' | 'reservations' | 'messages' | 'reservationDraft' | 'adminSession' | 'lastReservation' | 'config',
    string
  >>;
  /** In display order. The gallery filters and the owner's form are built from this list. */
  readonly categories: Readonly<Record<CreationCategory, string>>;
  /** Reserved in boxes of pieces instead of cake sizes. */
  readonly categoriesByPiece: readonly CreationCategory[];
  /** In the order an order goes through them. */
  readonly reservationStatuses: Readonly<Record<ReservationStatus, string>>;
}

type Language = 'en' | 'fr' | 'ar';
/** English text -> translation. {name} marks a value filled in by t(). */
type Dictionary = Readonly<Record<string, string>>;

interface SodamI18nApi {
  readonly language: Language;
  /** For dates, for example "fr-FR". */
  readonly locale: string;
  t(text: string, values?: Record<string, string | number>): string;
  add(language: Language, dictionary: Dictionary): void;
  translatePage(): void;
  setLanguage(language: Language): void;
  isPaused(): boolean;
  setPaused(paused: boolean): void;
  /** Keeps a phone number or a reference readable inside Arabic text. */
  ltr(value: string): string;
}

interface SodamDOMApi {
  one<T extends Element = HTMLElement>(selector: string, root?: ParentNode): T | null;
  all<T extends Element = HTMLElement>(selector: string, root?: ParentNode): T[];
  element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: unknown): HTMLElementTagNameMap[K];
  setText(target: string | HTMLElement | null, value: unknown, fallback?: string): HTMLElement | null;
  /** With a selector the handler also receives the matched element. Returns a function that removes the listener. */
  on(target: string | Element | null, event: string, selector: string, handler: (event: Event, match: Element) => void): () => void;
  on(target: string | Element | null, event: string, selector: null | undefined, handler: (event: Event) => void): () => void;
}

interface SodamStorageApi {
  read<T>(key: string, fallback: T): T;
  write<T>(key: string, value: T): T;
  remove(key: string): void;
  available(): boolean;
}

interface SodamFormatApi {
  date(value: string | Date | null | undefined, options?: Intl.DateTimeFormatOptions): string;
  timeRange(value: string | null | undefined): string;
  capitalize(value: string | null | undefined): string;
  digits(value: string | null | undefined): string;
  firstName(value: string | null | undefined): string;
  reference(): string;
}

type TextField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface SodamValidatorApi {
  email(value: string | null | undefined): boolean;
  phone(value: string | null | undefined): boolean;
  required(value: string | null | undefined): boolean;
  length(value: string | null | undefined, min?: number, max?: number): boolean;
  /** Shows or clears the message under a field. Returns true when there is no error. */
  message(input: TextField, errorText?: string, successText?: string): boolean;
}

interface SodamWhatsAppApi {
  /** Digits only, with the country code. Local Algerian numbers (0555…) become 213555… */
  normalize(value: string | null | undefined): string;
  link(number: string, text?: string): string;
  messageLink(text?: string): string;
}

interface ImageReadOptions {
  maxBytes?: number;
  maxDimension?: number;
  quality?: number;
}

interface SodamImagesApi {
  /** Resizes a JPG or PNG and returns it as a JPEG data URL. */
  read(file: File, options?: ImageReadOptions): Promise<string>;
}

interface SodamConfigApi {
  readonly defaults: Readonly<SiteConfig>;
  load(url?: string): Promise<SiteConfig>;
  get(): SiteConfig;
  get<K extends keyof SiteConfig>(key: K): SiteConfig[K];
  set(values: Partial<SiteConfig>): SiteConfig;
  /** Notice needed for a category, as hours and as text ("48 hours", "5 days"). */
  noticeFor(category?: CreationCategory): { hours: number; label: string };
}

interface SodamAuthApi {
  isAuthenticated(): boolean;
  signIn(email: string, password: string): boolean;
  signOut(): void;
  requireLogin(loginPath?: string): boolean;
  readonly key: string;
}

interface CreationsStoreApi {
  all(): Creation[];
  upsert(creation: Creation): void;
  remove(id: string): void;
  find(id: string | null | undefined): Creation | null;
  slugify(value: string): string;
  readonly key: string;
}

interface ReservationsStoreApi {
  all(): Reservation[];
  create(record: ReservationDraftData): Reservation;
  update(id: string | null, changes: Partial<Reservation>): Reservation | null;
  find(id: string | null | undefined): Reservation | null;
  saveAll(items: Reservation[]): Reservation[];
  /** True when the day (YYYY-MM-DD) has reached the daily limit. */
  isFull(date: string): boolean;
  readonly key: string;
}

interface MessagesStoreApi {
  all(): ContactMessage[];
  create(message: ContactMessageInput): ContactMessage;
  remove(id: string): void;
  readonly key: string;
}

type ReservationStepPage = 'reserve-pastry.html' | 'reserve-details.html' | 'reserve-contact.html';

interface ReservationDraftApi {
  get(): ReservationDraftData;
  update(values: ReservationDraftData): ReservationDraftData;
  clear(): void;
  /** Earliest moment this draft can be made for, from its pastry's notice period. */
  earliestStart(draft: ReservationDraftData): Date;
  /** Why the chosen date cannot be used, or null when it is fine. */
  dateProblem(draft: ReservationDraftData): 'missing' | 'notice' | 'full' | null;
  firstIncompletePage(draft: ReservationDraftData): ReservationStepPage | null;
  readonly key: string;
}

interface CreationTemplateApi {
  galleryCard(item: Creation): HTMLLIElement;
  polaroid(item: Creation): HTMLLIElement;
  signatureCard(item: Creation): HTMLLIElement;
}

interface OrderTrackerApi {
  /** The status in words, and what happens next. */
  describe(record: Reservation): { title: string; next: string };
  summary(record: Reservation): string;
  render(list: HTMLElement, status: ReservationStatus): void;
}

interface ReservationTemplatesApi {
  summary(draft?: ReservationDraftData): ReservationSummary;
  setText(id: string, value?: string | null, fallback?: string): void;
}

interface CarouselOptions {
  track: HTMLElement | null;
  thumbs?: HTMLElement | null;
  dots?: HTMLElement | null;
  previous?: HTMLButtonElement | null;
  next?: HTMLButtonElement | null;
}

interface SodamCarouselApi {
  init(options: CarouselOptions): { show(index: number, smooth?: boolean): void };
}

interface Window {
  // Loaded on every page
  SodamI18n: SodamI18nApi;
  SodamConstants: SodamConstantsApi;
  SodamDOM: SodamDOMApi;
  SodamStorage: SodamStorageApi;
  SodamFormat: SodamFormatApi;
  SodamValidator: SodamValidatorApi;
  SodamWhatsApp: SodamWhatsAppApi;
  SodamImages: SodamImagesApi;
  SodamConfig: SodamConfigApi;

  // Loaded only on the pages that need them
  SodamAuth?: SodamAuthApi;
  SodamCarousel?: SodamCarouselApi;
  CreationsStore?: CreationsStoreApi;
  ReservationsStore?: ReservationsStoreApi;
  MessagesStore?: MessagesStoreApi;
  ReservationDraft?: ReservationDraftApi;
  CreationTemplate?: CreationTemplateApi;
  ReservationTemplates?: ReservationTemplatesApi;
  OrderTracker?: OrderTrackerApi;
}

interface DocumentEventMap {
  /** key is null when everything may have changed. */
  'sodam:data-changed': CustomEvent<{ key: string | null }>;
  'sodam:motion': CustomEvent<{ paused: boolean }>;
}
