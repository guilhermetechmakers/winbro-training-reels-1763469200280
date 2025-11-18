// Common types for the application

export interface User {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  role: 'admin' | 'trainer' | 'operator' | 'customer_admin';
  created_at: string;
  updated_at: string;
}

export interface Reel {
  id: string;
  title: string;
  description: string;
  duration: number;
  thumbnail_url?: string;
  video_url: string;
  hls_url: string;
  transcript?: TranscriptSegment[];
  machine_model?: string;
  tooling?: string;
  process_step?: string;
  tags: string[];
  skill_level: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  status: 'draft' | 'pending' | 'published' | 'archived';
  customer_id?: string;
  uploader_id: string;
  created_at: string;
  updated_at: string;
}

export interface TranscriptSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  confidence?: number;
  speaker?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  target_roles: string[];
  prerequisites?: string[];
  estimated_time: number;
  modules: CourseModule[];
  status: 'draft' | 'published' | 'archived';
  visibility: 'public' | 'tenant' | 'internal';
  enrollment_method: 'open' | 'invite' | 'assignment';
  expiration_date?: string;
  created_at: string;
  updated_at: string;
}

export interface CourseModule {
  id: string;
  order: number;
  reel_id: string;
  reel?: Reel;
  quiz?: Quiz;
}

export interface Quiz {
  id: string;
  module_id: string;
  questions: QuizQuestion[];
  time_limit?: number;
  pass_threshold: number;
}

export interface QuizQuestion {
  id: string;
  type: 'single' | 'multiple';
  question: string;
  options: QuizOption[];
  correct_answer_ids: string[];
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  user_id: string;
  answers: Record<string, string[]>;
  score: number;
  passed: boolean;
  completed_at: string;
}

export interface Certificate {
  id: string;
  course_id: string;
  user_id: string;
  issued_at: string;
  verification_token: string;
  pdf_url?: string;
}

export interface Subscription {
  id: string;
  customer_id: string;
  plan_id: string;
  status: 'active' | 'canceled' | 'past_due';
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
}

export interface Invoice {
  id: string;
  customer_id: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'failed';
  pdf_url?: string;
  created_at: string;
}

export interface ReelVersion {
  id: string;
  reel_id: string;
  version_number: number;
  change_description: string;
  created_by: string;
  created_at: string;
  metadata_snapshot: Partial<Reel>;
}

export interface MetadataChangeHistory {
  id: string;
  reel_id: string;
  field_name: string;
  old_value: string;
  new_value: string;
  changed_by: string;
  changed_at: string;
}

export interface ReprocessJob {
  id: string;
  reel_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  quality_settings: {
    resolution: string;
    bitrate: string;
  };
  started_at?: string;
  completed_at?: string;
  error_message?: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  interval: 'month' | 'year';
  features: string[];
  max_users?: number;
  max_reels?: number;
  max_storage_gb?: number;
  is_popular?: boolean;
  created_at: string;
  updated_at: string;
}

export interface PromoCode {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  expiration_date?: string;
  usage_limit?: number;
  usage_count: number;
  is_active: boolean;
  created_at: string;
}

export interface PromoCodeValidation {
  valid: boolean;
  code?: string;
  discount_type?: 'percentage' | 'fixed';
  discount_value?: number;
  message?: string;
}

export interface BillingDetails {
  company_name: string;
  billing_address_line1: string;
  billing_address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  tax_id?: string;
}

export interface PaymentMethod {
  id: string;
  type: 'card';
  card_last4: string;
  card_brand: string;
  expiry_month: number;
  expiry_year: number;
  is_default: boolean;
}

export interface CheckoutRequest {
  plan_id: string;
  billing_details: BillingDetails;
  payment_method_id?: string;
  promo_code?: string;
  terms_accepted: boolean;
}

export interface CheckoutResponse {
  transaction_id: string;
  subscription_id: string;
  invoice_id: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed';
  message?: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  subscription_id?: string;
  plan_id: string;
  plan_name: string;
  amount: number;
  currency: string;
  discount_amount?: number;
  promo_code?: string;
  status: 'succeeded' | 'pending' | 'failed' | 'refunded';
  payment_method: string;
  invoice_url?: string;
  created_at: string;
}
