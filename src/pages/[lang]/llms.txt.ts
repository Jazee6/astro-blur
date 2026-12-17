import type {APIRoute} from "astro";
import {getNonDefaultLocales} from "../../utils/i18n";
import {createLlmsTxtResponse} from "../../utils/geo-response";

export function getStaticPaths() {
    return getNonDefaultLocales().map(locale => ({
        params: {lang: locale},
    }));
}

export const GET: APIRoute = (context) => {
    return createLlmsTxtResponse(context, context.params.lang!);
};
