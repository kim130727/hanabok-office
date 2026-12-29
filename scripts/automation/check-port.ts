import type { OfficeFilePort as Host } from "./contracts/v1/ports";
import type { OfficeFilePort as Office } from "../../src/contracts/ports";

export const acceptHost = (port: Host): Office => port;
export const acceptOffice = (port: Office): Host => port;
