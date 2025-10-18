import { validatePhoneNumber } from "@/utils/phoneValidator";

describe("Phone Numbers Validator", () => {
  describe("validatePhoneNumber", () => {
    test("should validate a valid UK phone number", () => {
      const result = validatePhoneNumber("+442071234567");
      expect(result.isValid).toBe(true);
      expect(result.countryCode).toBe("GB");
    });

    test("should validate a valid EGP phone number", () => {
      const result = validatePhoneNumber("+201210528772");
      expect(result.isValid).toBe(true);
      expect(result.countryCode).toBe("EG");
    });

    test("should validate a valid US phone number", () => {
      const result = validatePhoneNumber("+12025551234");
      expect(result.isValid).toBe(true);
      expect(result.formatted).toBe("+12025551234");
      expect(result.countryCode).toBe("US");
    });

    test("should reject phone number without country code", () => {
      const result = validatePhoneNumber("2025551234");
      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain("country code");
    });

    test("should reject empty phone number", () => {
      const result = validatePhoneNumber("");
      expect(result.isValid).toBe(false);
      expect(result.error).toBe("Phone number is required");
    });

    test("should reject phone number with invalid characters", () => {
      const result = validatePhoneNumber("+1202555abc");
      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });

    test("should accept phone number with spaces and hyphens and format to E.164", () => {
      const result = validatePhoneNumber("+1 (202) 555-1234");
      expect(result.isValid).toBe(true);
      expect(result.formatted).toBe("+12025551234");
      expect(result.countryCode).toBe("US");
    });

    test("should reject invalid phone number format", () => {
      const result = validatePhoneNumber("+1234");
      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });

    test("should handle whitespace-only input", () => {
      const result = validatePhoneNumber("   ");
      expect(result.isValid).toBe(false);
      expect(result.error).toBe("Phone number is required");
    });

    test("should validate international phone numbers correctly", () => {
      const testCases = [
        { phone: "+33612345678", country: "FR" },
        { phone: "+81 90-1234-5678", country: "JP" },
        { phone: "+49 151 12345678", country: "DE" },
      ];

      testCases.forEach(({ phone, country }) => {
        const result = validatePhoneNumber(phone);
        expect(result.isValid).toBe(true);
        expect(result.countryCode).toBe(country);
        expect(result.formatted).toBeDefined();
      });
    });
  });
});
