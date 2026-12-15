/* The window.* objects the scripts use to talk to each other. */

interface SodamConstantsApi {
  readonly storagePrefix: string;
  readonly events: { readonly dataChanged: 'sodam:data-changed' };
  readonly keys: Readonly<Record<
    'creations' | 'reservations' | 'messages' | 'reservationDraft' | 'adminSession' | 'lastReservation' | 'config' | 'demoAdded' | 'samplesAdded' | 'lastBackup',
    string
  >>;
  /** In display order. The gallery filters and the owner's form are built from this list. */
  readonly categories: Readonly<Record<CreationCategory, string>>;
  /** Reserved in boxes of pieces instead of cake sizes. */
  readonly categoriesByPiece: readonly CreationCategory[];
  /** Every time window the kitchen can offer, in the order of the day. */
  readonly timeSlots: readonly string[];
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
  firstName(value: string | null | undefined): string;
  reference(): string;
  /** 6500 → "6,500 DA" */
  money(value: number): string;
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
  get<K extends keyof SiteConfig>(key: K): SiteConfig[K];
  /** A copy of the rules the owner can change in admin/rules.html. */
  rules(): ReservationRules;
  /** Checks and saves the rules. Throws an Error with a message for the owner when one is not valid. */
  setRules(rules: ReservationRules): void;
  /** Why the kitchen takes no orders that day (YYYY-MM-DD): the owner's note, "Day off", or null when open. */
  closedReason(date: string, rules?: ReservationRules): string | null;
  /** Notice needed for a category, as hours and as text ("48 hours", "5 days"). */
  /** label: "48 hours" or "5 days"; short: "48h" or "5 days", for the small notes. */
  noticeFor(category?: CreationCategory): { hours: number; label: string; short: string };
}

interface SodamAuthApi {
  isAuthenticated(): boolean;
  signIn(email: string, password: string): boolean;
  signOut(): void;
  requireLogin(loginPath?: string): boolean;
  /** After signing in: the page that asked for it, or the overview. */
  nextPage(): string;
}

interface CreationsStoreApi {
  /** The title or description to show: a sample's translated, the owner's as written. */
  text(item: Creation, field: 'title' | 'description'): string;
  readonly maxSignatures: number;
  /** For the home page: the ones the owner chose, or the newest while none is chosen. */
  signatures(): Creation[];
  /** Published creations, newest first. */
  published(): Creation[];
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
  /** Deletes these reservations for good. */
  remove(ids: string[]): void;
  saveAll(items: Reservation[]): Reservation[];
  /** The days (YYYY-MM-DD) that have reached the daily limit. */
  fullDays(): Set<string>;
  readonly key: string;
}

interface MessagesStoreApi {
  create(message: ContactMessageInput): ContactMessage;
  /** Newest first. */
  all(): ContactMessage[];
  update(id: string, changes: Partial<ContactMessage>): void;
  remove(id: string): void;
  readonly key: string;
}

type ReservationStepPage = 'reserve-pastry.html' | 'reserve-details.html' | 'reserve-contact.html';

interface ReservationDraftApi {
  get(): ReservationDraftData;
  /** Saves what collect() returns when the visitor leaves the page by any link, so "Back" loses nothing. */
  keepOnLeave(collect: () => ReservationDraftData): void;
  update(values: ReservationDraftData): ReservationDraftData;
  clear(): void;
  /** Earliest moment this draft can be made for, from its pastry's notice period. */
  earliestStart(draft: ReservationDraftData): Date;
  /** Why the chosen date cannot be used, or null when it is fine. */
  dateProblem(draft: ReservationDraftData): 'missing' | 'notice' | 'closed' | 'time' | 'full' | null;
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
  init(options: CarouselOptions): void;
}

/* A script is only there when the page has its <script> tag, so a page must load every script that its own
   scripts use. The README lists them. A missing one stops the page with "Cannot read properties of undefined". */
interface Window {
  // Loaded on every page
  SodamI18n: SodamI18nApi;
  SodamConstants: SodamConstantsApi;
  SodamStorage: SodamStorageApi;
  SodamConfig: SodamConfigApi;

  // Loaded only on the pages that need them
  SodamFormat: SodamFormatApi;
  SodamValidator: SodamValidatorApi;
  SodamWhatsApp: SodamWhatsAppApi;
  SodamImages: SodamImagesApi;
  SodamAuth: SodamAuthApi;
  SodamCarousel: SodamCarouselApi;
  CreationsStore: CreationsStoreApi;
  ReservationsStore: ReservationsStoreApi;
  MessagesStore: MessagesStoreApi;
  ReservationDraft: ReservationDraftApi;
  CreationTemplate: CreationTemplateApi;
  ReservationTemplates: ReservationTemplatesApi;
  OrderTracker: OrderTrackerApi;
}

interface DocumentEventMap {
  /** key is null when everything may have changed. */
  'sodam:data-changed': CustomEvent<{ key: string | null }>;
  'sodam:motion': CustomEvent<{ paused: boolean }>;
}
