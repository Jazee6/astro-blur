import type {APIRoute} from "astro";
import {getDefaultLocale} from "../utils/i18n";
import {createLlmsTxtResponse} from "../utils/geo-response";

export const GET: APIRoute = (context) => {
    return createLlmsTxtResponse(context, getDefaultLocale());
};
