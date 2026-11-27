// Customer form for the app (same fields and payload as the website's customer dialog).

export interface CustomerForm {
  name: string;
  phone: string;
  email: string;
  address: string;
  gstNumber: string;
}

export const EMPTY_CUSTOMER_FORM: CustomerForm = { name: "", phone: "", email: "", address: "", gstNumber: "" };

export function customerFormFrom(customer: any): CustomerForm {
  return {
    name: customer?.name || "",
    phone: customer?.phone || "",
    email: customer?.email || "",
    address: customer?.address?.street || "",
    gstNumber: customer?.gstNumber || "",
  };
}

/** Message to show, or null when the form can be saved. */
export function validateCustomerForm(form: CustomerForm): string | null {
  return form.name.trim() && form.phone.trim() ? null : "Name and phone are required";
}

export function toCustomerPayload(form: CustomerForm) {
  return {
    name: form.name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    address: { street: form.address.trim(), city: "", state: "", zipCode: "", country: "India" },
    gstNumber: form.gstNumber.trim(),
  };
}
