// Keep the Node verification API's Buffer return type for existing comparators.
import { readZipEntries as readPortableZip } from "../src/adapters/office/ooxmlPackage.js";
export { inspectOoxmlPackage } from "../src/adapters/office/ooxmlPackage.js";

export function readZipEntries(input, overrides) {
  const { entries, readEntryBytes } = readPortableZip(input, overrides);
  return {
    entries,
    readEntryBytes(name) {
      const bytes = readEntryBytes(name);
      return bytes && Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    },
  };
}
