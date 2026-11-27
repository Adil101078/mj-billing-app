// Settings form helpers shared by the website's Settings page and the Android app.
import type { ProductType } from "@/lib/invoice/calculations";

export const DEFAULT_SETTINGS_FORM = {
  shopName: "",
  address: "",
  phone: "",
  email: "",
  gstNumber: "",
  logo: "",
  cgstRate: 0,
  sgstRate: 0,
  productTypes: [] as ProductType[],
};

export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const LOGO_TOO_LARGE_MESSAGE = "Logo size should be less than 2MB";

/** Reads an image file as a data URL; rejects files over 2MB. */
export function readLogoAsDataUrl(file: File): Promise<string> {
  if (file.size > MAX_LOGO_BYTES) {
    return Promise.reject(new Error(LOGO_TOO_LARGE_MESSAGE));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the logo"));
    reader.readAsDataURL(file);
  });
}

export function addProductType(list: ProductType[]): ProductType[] {
  return [...list, { name: "", ratePerTenGram: 0, hsnCode: "" }];
}

export function updateProductType(
  list: ProductType[],
  index: number,
  field: "name" | "ratePerTenGram" | "hsnCode",
  value: string | number
): ProductType[] {
  const updated = [...list];
  updated[index] = { ...updated[index], [field]: value };
  return updated;
}

export function removeProductType(list: ProductType[], index: number): ProductType[] {
  return list.filter((_, i) => i !== index);
}
