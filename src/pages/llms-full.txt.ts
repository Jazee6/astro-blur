import type {APIRoute} from "astro";
import {getDefaultLocale} from "../utils/i18n";
import {createLlmsFullTxtResponse} from "../utils/geo-response";

export const GET: APIRoute = (context) => {
    return createLlmsFullTxtResponse(context, getDefaultLocale());
};
