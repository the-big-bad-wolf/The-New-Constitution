import type { APIRoute } from "astro";
import { geoCentroid } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import detailedAtlas from "world-atlas/countries-50m.json";
import compactAtlas from "world-atlas/countries-110m.json";
import type { GlobeData } from "../utils/globe";

type Atlas = Topology<{ countries: GeometryCollection<{ name: string }> }>;
type Country = Atlas["objects"]["countries"]["geometries"][number];

const compact = compactAtlas as unknown as Atlas;
const detailed = detailedAtlas as unknown as Atlas;

/** The atlas uses ISO numeric ids ("578"); Cloudflare reports alpha-2 ("NO"). */
const toCode = (country: Country): string | undefined => {
  // Kosovo has no ISO number, but Cloudflare reports it as "XK".
  if ((country.properties as { name?: string }).name === "Kosovo") {
    return "XK";
  }

  return country.id === undefined
    ? undefined
    : new Intl.Locale(`und-${country.id}`).region;
};

/** Built once at build time: a small world map plus dots for tiny countries. */
export const GET: APIRoute = () => {
  const geometries = compact.objects.countries.geometries.map((country) => ({
    ...country,
    id: toCode(country),
    properties: {},
  }));
  const drawn = new Set(geometries.map((country) => country.id));
  const dots: GlobeData["dots"] = {};

  for (const country of detailed.objects.countries.geometries) {
    const code = toCode(country);

    if (code && !drawn.has(code)) {
      const [longitude, latitude] = geoCentroid(feature(detailed, country));
      dots[code] = [Number(longitude.toFixed(2)), Number(latitude.toFixed(2))];
    }
  }

  const data: GlobeData = {
    map: {
      ...compact,
      objects: { countries: { type: "GeometryCollection", geometries } },
    },
    dots,
  };

  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json" },
  });
};
