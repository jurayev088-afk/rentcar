export type ApiRole = "USER" | "COMPANY" | "ADMIN";

export type ApiUser = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  role: ApiRole;
  status: string;
  avatarUrl?: string | null;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  createdAt?: string;
  company?: {
    id: string;
    name: string;
    status: string;
    logoUrl?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    ratingAvg?: number;
    ratingCount?: number;
  } | null;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: {
    id: string;
    role: ApiRole;
    status: string;
  };
};

export type Paginated<T> = {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type Region = {
  id: string;
  name: string;
  nameUz?: string | null;
  sortOrder?: number;
  districts?: District[];
};

export type District = {
  id: string;
  name: string;
  regionId: string;
};

export type Category = {
  id: string;
  name: string;
  nameUz?: string | null;
  slug?: string | null;
  iconUrl?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
};

export type Company = {
  id: string;
  name: string;
  logoUrl?: string | null;
  phone?: string | null;
  address?: string | null;
  description?: string | null;
  lat?: number | null;
  lng?: number | null;
  ratingAvg: number;
  ratingCount: number;
  _count?: { cars?: number; bookings?: number };
};

export type ApiCompanyBrief = {
  id: string;
  name: string;
  logoUrl?: string | null;
  phone?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  ratingAvg?: number;
  ratingCount?: number;
};

export type CarImage = {
  id?: string;
  url: string;
  thumbnailUrl?: string | null;
  isPrimary?: boolean;
};

export type ApiCar = {
  id: string;
  brand: string;
  model: string;
  year: number;
  dailyPrice: number | string;
  regionDailyPrice?: number | string | null;
  hourlyPrice?: number | string | null;
  oldPrice?: number | string | null;
  deposit?: number | string | null;
  licenseRequired?: boolean;
  deliveryAvailable?: boolean;
  seats?: number;
  fuelType?: string;
  fuelTypes?: string[];
  transmission?: string;
  status?: string;
  /** Hozir CONFIRMED/ACTIVE bron oralig‘ida */
  isRented?: boolean;
  rentedFrom?: string | null;
  rentedUntil?: string | null;
  /** PENDING_COMPANY bron */
  isBooked?: boolean;
  /** CarStatus.PENDING yoki PENDING_COMPANY bron — “Bron qilinmoqda” */
  isUnderReview?: boolean;
  color?: string | null;
  plateNumber?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  description?: string | null;
  rules?: string | null;
  airCondition?: boolean | null;
  engineCapacity?: number | null;
  engineVolume?: number | string | null;
  minDays?: number | null;
  dailyKmLimit?: number | null;
  phone?: string | null;
  bookingsCount?: number;
  viewsCount?: number;
  busyRanges?: { startAt: string; endAt: string }[];
  images?: CarImage[];
  company?: ApiCompanyBrief | null;
  region?: { id: string; name: string; nameUz?: string | null } | null;
  district?: { id: string; name: string; nameUz?: string | null } | null;
  category?: Category | null;
};

/** GET /mashinalar?limit=50 — xarita markerlari uchun avtomobil payloadi */
export type ApiCarMarker = {
  id: string;
  brand: string;
  model: string;
  year?: number;
  dailyPrice: number | string;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  images?: CarImage[];
  companyId?: string | null;
  company?: ApiCompanyBrief | null;
  region?: { name: string; nameUz?: string | null } | null;
  district?: { name: string; nameUz?: string | null } | null;
};

export type HomeData = {
  topCars: ApiCar[];
  newestCars: ApiCar[];
  categories: Category[];
  brands: string[];
  brandCards?: { brand: string; imageUrl: string }[];
  topCompanies?: Company[];
  regions: Region[];
  stats: {
    companiesCount: number;
    carsCount: number;
  };
};

export type CarsQuery = {
  brand?: string;
  model?: string;
  regionId?: string;
  categoryId?: string;
  companyId?: string;
  minPrice?: number;
  maxPrice?: number;
  /** limit = km limiti bor, unlimited = limitsiz, yo‘q = ikkalasi */
  km?: "limit" | "unlimited";
  /** none = pravasiz, required = prava kerak, yo‘q = hammasi */
  license?: "none" | "required";
  /** Kompaniya sahifasida ijaradagilar ham; katalogda default false */
  includeRented?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  search?: string;
};
