import apiClient from "@/lib/apiClient";

export type ServiceListFilters = {
  page?: number;
  limit?: number;
  searchTerm?: string;
  categoryId?: string;
  sortBy?: "createdAt" | "price" | "name";
  sortOrder?: "asc" | "desc";
  category?: string;
  location?: string;
  minRating?: number;
  maxPrice?: number;
};

export type ServiceAvailabilitySlot = {
  id: string;
  technicianId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
};

export type ServiceDetailsTechnician = {
  availabilitySlots?: ServiceAvailabilitySlot[];
  skills?: string[];
  hourlyRate?: string | number | null;
  userName?: string | null;
  avgRating?: string | number | null;
  experienceYears?: number | null;
  isAvailable?: boolean;
  user?: {
    name?: string;
    address?: string | null;
    image?: string | null;
  } | null;
};

export type ServiceDetailsData = {
  id: string;
  name: string;
  description?: string | null;
  price: string | number;
  duration: number;
  category?: {
    name?: string;
  } | null;
  technician?: ServiceDetailsTechnician | null;
};

export function HomePageServiceList() {
  return apiClient("/services/homepage/");
}

export function ServiceList(filters: ServiceListFilters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  const query = params.toString();

  return apiClient(`/services/${query ? `?${query}` : ""}`);
}

export function ServiceDetails(id: string) {
  return apiClient(`/services/${id}`);
}

export type CreateServicePayload = {
  name: string;
  description: string;
  price: number;
  duration: number;
  categoryId: string;
};

export async function createService(payload: CreateServicePayload) {
  return apiClient("/services", {
    method: "POST",
    body: payload,
  });
}
export function MyServiceList(filters: { page?: number; limit?: number }) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  });

  const query = params.toString();

  return apiClient(`/services/my-services${query ? `?${query}` : ""}`);
}

export function deleteService(id: string) {
  return apiClient(`/services/${id}`, {
    method: "DELETE",
  });
}

export type UpdateServicePayload = {
  name: string;
  description: string;
  price: number;
  duration: number;
  categoryId: string;
};

export async function updateService(id: string, payload: UpdateServicePayload) {
  return apiClient(`/services/${id}`, {
    method: "PATCH",
    body: payload,
  });
}
