import type {APIRoute} from "astro";
import {getNonDefaultLocales} from "../../utils/i18n";
import {buildSiteOgInput, createOgImageResponse} from "../../utils/og";

export function getStaticPaths() {
    return getNonDefaultLocales().map(locale => ({
        params: {lang: locale},
    }));
}

export const GET: APIRoute = (context) => {
    const input = buildSiteOgInput(context.params.lang!, context.site);
    return createOgImageResponse(input);
};
