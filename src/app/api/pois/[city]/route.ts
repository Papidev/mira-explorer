import { visitorContent } from "@/server/visitorContent";

type Context = {
  params: Promise<{ city: string }>;
};

/**
 * Every POI on the city map, without its preview (see `previews`). The map page leaves the list
 * out of its HTML: writing ~1,000 places into each page took most of the server's time.
 */
export const GET = async (_request: Request, { params }: Context) => {
  const { city } = await params;
  const map = await visitorContent.map(city);
  if (map.status === "found")
    return Response.json(
      {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        pois: map.pois.map(({ previewDescription, shortDescription, mainImageUrl, ...poi }) => poi),
      },
      // Short, so the CDN adds at most 10 minutes to the online reads' 10-minute recheck.
      { headers: { "Cache-Control": "public, s-maxage=600" } },
    );
  return Response.json({ pois: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
};
