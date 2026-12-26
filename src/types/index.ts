export type CarStatus =
  | "MAVJUD"
  | "IJARADA"
  | "BRON_QILINGAN"
  | "PENDING"
  | "REJECTED"
  | "INACTIVE"

export const statusConfig = {
  MAVJUD: {
    color: "success",
    label: "Mavjud",
  },
  IJARADA: {
    color: "rejected",
    label: "Ijarada",
  },
  BRON_QILINGAN: {
    color: "processing",
    label: "Bron qilinmoqda",
  },
  PENDING: {
    color: "warning",
    label: "Bron qilinmoqda",
  },
  REJECTED: {
    color: "error",
    label: "Rad etilgan",
  },
  INACTIVE: {
    color: "default",
    label: "Faol emas",
  },
  MAVJUD_EMAS: {
    color: "default",
    label: "Mavjud emas",
  },
}

export const carStatus = [
  {
    label: "Bron qilinmoqda",
    value: "PENDING",
    color: "gold",
  },
  {
    label: "Mavjud",
    value: "MAVJUD",
    color: "green",
  },
  {
    label: "Ijarada",
    value: "IJARADA",
    color: "blue",
  },
  {
    label: "Bron qilinmoqda",
    value: "BRON_QILINGAN",
    color: "orange",
  },
  {
    label: "Rad etilgan",
    value: "REJECTED",
    color: "red",
  },
  {
    label: "Faol emas",
    value: "INACTIVE",
    color: "default",
  },
];


export type CarCompanyInfo = {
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

/** Xarita markeri (HomeMap / LocationPicker) */
export type CarMarkerItem = {
  id: string;
  brand: string;
  model: string;
  year?: number;
  price: number;
  address: string;
  image: string;
  lat: number;
  lng: number;
  companyId?: string;
  company?: CarCompanyInfo | null;
};

/** Xaritadagi kompaniya markeri (bir nechta avtomobil bitta nuqtada) */
export type CompanyMapMarker = {
  id: string;
  name: string;
  logoUrl?: string | null;
  phone?: string | null;
  address: string;
  lat: number;
  lng: number;
  ratingAvg: number;
  ratingCount: number;
  cars: CarMarkerItem[];
};

export interface Car {
  id: string;
  companyId?: string;
  companyName?: string;
  address: string;
  agreement: boolean;
  airCondition: boolean;
  brand: string;
  category: string;
  color: string;
  deposit: number;
  regionPrice: number;
  hourlyPrice: number;
  licenseRequired: boolean;
  deliveryAvailable?: boolean;
  description: string;
  district: string;
  engine: number;
  fuel: string;
  fuels?: string[];
  images: any[];
  minDays: number;
  dailyKmLimit?: number | null;
  model: string;
  number: string;
  oldPrice: number;
  price: number;
  region: string;
  rules: string;
  seats: number;
  transmission: string;
  year: number;
  status: CarStatus;
  phone: string;
  bookingsCount?: number;
  rentedFrom?: string | null;
  rentedUntil?: string | null;
}



export enum UsersRole {
  OWNER = "OWNER",
  RENTER = "RENTER"
}

export interface RegisterRenterType {
  firstName: string,
  lastName: string,
  email: string,
  phone: string,
  password: string,
  role: UsersRole
}

export interface LoginType {
  email: string,
  password: string
}

import type { Dayjs } from "dayjs";
import type { UploadFile } from "antd";

export type BookingType = {
  id: string | number;
  birthDate: Dayjs;
  comment: string;
  endDate: Dayjs;
  firstName: string;
  lastName: string;
  passportNumber: string;
  passportImg: UploadFile[];
  phone: string;
  pravaImg: UploadFile[];
  startDate: Dayjs;
  status: "PENDING" | "CONFIRMED" | "REJECTED";
};

export enum CarRenterStatus {
  Kutilmoqda = "Kutilmoqda",
  Tasdiqlangan = "Tasdiqlangan",
  Faol = "Faol",
  Yakunlangan = "Yakunlangan",
  BekorQilingan = "Bekor qilingan",
  RadEtilgan = "Rad etilgan",
}

/** Ijarachi kabinetidagi bronlar ro‘yxati (jadval mock/API) */
export interface Booking {
  id: string;
  car: string;
  startDate: string;
  endDate: string;
  price: string;
  status: CarRenterStatus;
  phone: string;
  image: string;
  companyId?: string;
  companyName?: string;
  rating?: number;
}