import { createImageProxy } from "@museumsufer/core/image-proxy";
import { USER_AGENT } from "./shared";

const ALLOWED_HOSTS = new Set([
  "www.landau.de",
  "kulturnetz-landau.de",
  "www.suedlicheweinstrasse.de",
  "www.pfalz.de",
  "hambacher-schloss.de",
]);

/** Broadsides show at ~400 CSS px and the event page at 608; one width serves both. */
export const IMAGE_WIDTH = 800;

export const { handleImageProxy, imageProxyUrl } = createImageProxy({
  userAgent: USER_AGENT,
  allowedHosts: ALLOWED_HOSTS,
  widths: [IMAGE_WIDTH],
  passthroughDisallowed: true,
});
