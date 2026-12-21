import { apiRequest } from "@/infrastructure/api/client";
import {
  resolveServiceImage,
  SERVICE_CATEGORIES,
  type ServiceItem,
  type ServiceCategory,
} from "@/features/catalog/model/services";

export type PublicService = ServiceItem & {
  category: string;
  categoryNote: string | null;
};

export const PUBLIC_SERVICES_QUERY_KEY = ["public-services"] as const;

export const FALLBACK_PUBLIC_SERVICES: PublicService[] = SERVICE_CATEGORIES.flatMap(
  (category) =>
    category.items.map((service) => ({
      ...service,
      category: category.title,
      categoryNote: category.note ?? null,
    })),
);

export function groupPublicServices(services: PublicService[]): ServiceCategory[] {
  const categories = new Map<string, ServiceCategory>();

  for (const service of services) {
    let category = categories.get(service.category);
    if (!category) {
      category = {
        title: service.category,
        ...(service.categoryNote ? { note: service.categoryNote } : {}),
        items: [],
      };
      categories.set(service.category, category);
    }
    category.items.push(service);
  }

  return [...categories.values()];
}

export async function fetchPublicServices(): Promise<PublicService[]> {
  const {data} = await apiRequest<{data: {id: string; name: string; category: string; category_note: string | null; price: string; amount: number; duration: string; image_key: string | null; summary: string; includes: string[] | null}[]}>('/api/public/services');

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    categoryNote: row.category_note,
    price: row.price,
    amount: row.amount,
    duration: row.duration,
    image: resolveServiceImage(row.image_key, row.id),
    summary: row.summary,
    includes: row.includes ?? [],
  }));
}
