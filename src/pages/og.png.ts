import type {APIRoute} from "astro";
import {getDefaultLocale} from "../utils/i18n";
import {buildSiteOgInput, createOgImageResponse} from "../utils/og";

export const GET: APIRoute = (context) => {
    const input = buildSiteOgInput(getDefaultLocale(), context.site);
    return createOgImageResponse(input);
};
