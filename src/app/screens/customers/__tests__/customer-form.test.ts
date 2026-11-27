import { describe, it, expect } from "vitest";
import { customerFormFrom, toCustomerPayload, validateCustomerForm } from "../customer-form";

describe("customer form", () => {
  it("builds the website's customer payload", () => {
    expect(
      toCustomerPayload({ name: " Ramesh ", phone: "98765 43210", email: "", address: "Main Road", gstNumber: "" })
    ).toEqual({
      name: "Ramesh",
      phone: "98765 43210",
      email: "",
      address: { street: "Main Road", city: "", state: "", zipCode: "", country: "India" },
      gstNumber: "",
    });
  });

  it("fills the form from a saved customer", () =>
    expect(customerFormFrom({ name: "Sunita", phone: "9", address: { street: "Bazaar" } })).toEqual({
      name: "Sunita",
      phone: "9",
      email: "",
      address: "Bazaar",
      gstNumber: "",
    }));

  it("requires name and phone", () => {
    expect(validateCustomerForm({ name: "", phone: "9", email: "", address: "", gstNumber: "" })).toBe(
      "Name and phone are required"
    );
    expect(validateCustomerForm({ name: "A", phone: " ", email: "", address: "", gstNumber: "" })).toBe(
      "Name and phone are required"
    );
    expect(validateCustomerForm({ name: "A", phone: "9", email: "", address: "", gstNumber: "" })).toBeNull();
  });
});
