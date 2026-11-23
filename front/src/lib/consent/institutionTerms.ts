/**
 * Terms of Use an institution accepts to register.
 *
 * MUST match INSTITUTION_TERMS_VERSION in
 * back/src/shared/consent/institution-terms.ts. There is no shared package
 * between front and back, so the value is copied by hand. The back refuses
 * any version other than its own, so a mismatch fails loudly.
 */
export const INSTITUTION_TERMS_VERSION = "2026-11-11";

/** Route of the Terms of Use, linked from every acceptance checkbox. */
export const INSTITUTION_TERMS_PATH = "/termos";
