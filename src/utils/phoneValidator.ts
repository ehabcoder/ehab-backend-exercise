import {
  parsePhoneNumberFromString,
  isValidPhoneNumber,
} from "libphonenumber-js";

export interface PhoneValidationResult {
  isValid: boolean;
  error?: string;
  formatted?: string;
  countryCode?: string;
}

/**
 * Validates and formats phone numbers for international use
 */
export function validatePhoneNumber(
  phoneNumber: string
): PhoneValidationResult {
  if (!phoneNumber || phoneNumber.trim() === "") {
    return {
      isValid: false,
      error: "Phone number is required",
    };
  }

  const trimmed = phoneNumber.trim();

  try {
    if (!isValidPhoneNumber(trimmed)) {
      return {
        isValid: false,
        error:
          "Invalid phone number format. Must include country code (e.g., +1234567890)",
      };
    }

    const phoneNumberObj = parsePhoneNumberFromString(trimmed);

    if (!phoneNumberObj) {
      return {
        isValid: false,
        error: "Unable to parse phone number",
      };
    }

    return {
      isValid: true,
      formatted: phoneNumberObj.format("E.164"),
      countryCode: phoneNumberObj.country,
    };
  } catch (error) {
    return {
      isValid: false,
      error: "Invalid phone number format",
    };
  }
}
