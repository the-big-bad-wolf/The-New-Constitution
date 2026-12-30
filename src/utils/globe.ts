import {
  type GeoPermissibleObjects,
  geoGraticule10,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

export interface GlobeData {
  map: Topology<{ countries: GeometryCollection }>;
  /** Longitude and latitude of countries too small to appear on the map. */
  dots: Record<string, [number, number]>;
}

const DEGREES_PER_SECOND = 8;
const TILT = -15;

export const createGlobe = (
  canvas: HTMLCanvasElement,
  { map, dots }: GlobeData,
  visited: string[],
  spinning: boolean,
): void => {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not supported");
  }

  const visitedCodes = new Set(visited);
  const { countries } = map.objects;
  const land = feature(map, countries);
  const borders = mesh(map, countries, (a, b) => a !== b);
  const highlighted: GeoPermissibleObjects = {
    type: "FeatureCollection",
    features: land.features.filter((country) =>
      visitedCodes.has(String(country.id)),
    ),
  };
  const highlightedDots: GeoPermissibleObjects = {
    type: "MultiPoint",
    coordinates: visited.flatMap((code) => (dots[code] ? [dots[code]] : [])),
  };
  const graticule = geoGraticule10();

  const styles = getComputedStyle(canvas);
  const oceanColor = styles.getPropertyValue("--color-neutral");
  const landColor = styles.getPropertyValue("--color-primary");
  const accentColor = styles.getPropertyValue("--color-accent");

  const projection = geoOrthographic();
  const path = geoPath(projection, context);
  let longitude = 0;
  let size = 0;
  let visible = false;
  let dragging = false;
  let frame = 0;
  let lastTime = 0;

  const fill = (shape: GeoPermissibleObjects, color: string, alpha = 1) => {
    context.beginPath();
    path(shape);
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.fill();
  };

  const stroke = (shape: GeoPermissibleObjects, color: string, alpha = 1) => {
    context.beginPath();
    path(shape);
    context.globalAlpha = alpha;
    context.strokeStyle = color;
    context.lineWidth = 0.5;
    context.stroke();
  };

  const draw = () => {
    projection.rotate([longitude, TILT]);
    context.clearRect(0, 0, size, size);
    fill({ type: "Sphere" }, oceanColor);
    stroke(graticule, landColor, 0.15);
    fill(land, landColor, 0.35);
    fill(highlighted, accentColor);
    stroke(borders, oceanColor);
    fill(highlightedDots, accentColor);
  };

  const tick = (time: number) => {
    // Cap the step so the globe doesn't jump after a stalled frame.
    const seconds = Math.min(time - lastTime, 100) / 1000;
    lastTime = time;
    longitude = (longitude + seconds * DEGREES_PER_SECOND) % 360;
    draw();
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    cancelAnimationFrame(frame);

    if (spinning && visible && !dragging) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  new ResizeObserver(() => {
    const scale = window.devicePixelRatio || 1;
    size = canvas.clientWidth;
    canvas.width = Math.round(size * scale);
    canvas.height = Math.round(size * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    projection.translate([size / 2, size / 2]).scale(size / 2 - 1);
    path.pointRadius(Math.max(size / 130, 2.5));
    draw();
  }).observe(canvas);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);

  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    update();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (dragging) {
      longitude += (event.movementX / size) * 120;
      draw();
    }
  });
  canvas.addEventListener("lostpointercapture", () => {
    dragging = false;
    update();
  });
};
