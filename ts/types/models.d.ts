/* Data shapes shared by the whole site. */

type CreationCategory =
  | 'pavlova' | 'dome-cakes' | 'custom-cakes' | 'fruit-cakes'
  | 'tarts' | 'choux' | 'macarons' | 'cookies' | 'dessert-boxes'
  | 'seasonal';
type CreationStatus = 'draft' | 'published';

interface Creation {
  id: string;
  title: string;
  description: string;
  servings: string;
  category: CreationCategory;
  /** YYYY-MM-DD */
  date: string;
  status: CreationStatus;
  /** Data URLs; the first one is the cover. */
  photos: string[];
  /** Chosen by the owner for "Our signatures" on the home page. */
  signature?: boolean;
  updatedAt: string;
}

type ReservationStatus = 'new' | 'confirmed' | 'deposit-paid' | 'ready' | 'completed' | 'cancelled';
type Fulfilment = 'delivery' | 'pickup';

/** Filled in step by step by the reserve-*.html pages, so every field can be missing. */
interface ReservationDraftData {
  // Step 1: pastry
  pastry?: string;
  pastryName?: string;
  pastryPhoto?: string;
  /** Decides the notice period. */
  category?: CreationCategory;
  creationId?: string;
  size?: string;
  servings?: string;
  quantity?: number;
  // Custom request page: only for a custom cake
  occasion?: string;
  flavours?: string;
  idea?: string;
  // Step 2: details
  /** YYYY-MM-DD */
  date?: string;
  /** For example "14:00-16:00" */
  time?: string;
  fulfilment?: Fulfilment;
  message?: string;
  allergies?: string;
  /** Data URLs */
  inspiration?: string[];
  // Step 3: contact
  name?: string;
  phone?: string;
  email?: string;
  street?: string;
  area?: string;
  city?: string;

  updatedAt?: string;
}

interface Reservation extends ReservationDraftData {
  id: string;
  status: ReservationStatus;
  /** Missing on the demo rows. */
  createdAt?: string;
  // Only the owner sees these three
  /** The price agreed with the customer, in DA. */
  quote?: number;
  /** In DA. */
  depositReceived?: number;
  ownerNotes?: string;
}

interface ReservationSummary {
  pastry: string;
  size: string;
  date: string;
  time: string;
  fulfilment: string;
  address: string;
}

interface ContactMessageInput {
  name: string;
  email: string;
  message: string;
}

interface ContactMessage extends ContactMessageInput {
  id: string;
  createdAt: string;
  /** Set once the owner has opened it. */
  read?: boolean;
}

interface SiteConfig {
  businessName: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  hours: string[];
  noticeHours: number;
  /** Custom cakes need longer than noticeHours. */
  customCakeNoticeDays: number;
  /** Reservations accepted per day, cancelled ones not counted. */
  dailyLimit: number;
  /** Asked for once the owner has confirmed the order and its price. */
  depositPercent: number;
  /** The time windows offered, for example "14:00-16:00", in the order of the day. */
  timeSlots: string[];
  /** Days of the week without orders, as Date.getDay(): 0 is Sunday. */
  closedWeekdays: number[];
  /** Holidays and other days the kitchen is closed. */
  closedDates: ClosedPeriod[];
}

interface ClosedPeriod {
  /** YYYY-MM-DD, the first closed day */
  from: string;
  /** YYYY-MM-DD, the last closed day (the same as from for one day) */
  to: string;
  note?: string;
}

/** The part of SiteConfig the owner changes in admin/rules.html. */
type ReservationRules = Pick<SiteConfig, 'noticeHours' | 'customCakeNoticeDays' | 'dailyLimit' | 'depositPercent' | 'timeSlots' | 'closedWeekdays' | 'closedDates'>;
