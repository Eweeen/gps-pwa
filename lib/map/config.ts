import { StyleItem } from "map-gl-style-switcher";
import { Map } from "maplibre-gl";

export const styles: StyleItem[] = [
  {
    id: "voyager",
    name: "Voyager",
    image:
      "https://raw.githubusercontent.com/muimsd/map-gl-style-switcher/refs/heads/main/public/voyager.png",
    styleUrl: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
    description: "Voyager style from Carto",
  },
  {
    id: "arcgis-hybrid",
    name: "ArcGIS",
    image:
      "https://raw.githubusercontent.com/muimsd/map-gl-style-switcher/refs/heads/main/public/arcgis-hybrid.png",
    styleUrl:
      "https://raw.githubusercontent.com/go2garret/maps/main/src/assets/json/arcgis_hybrid.json",
    description: "ArcGIS hybrid style from Carto",
  },
  {
    id: "dark-matter",
    name: "Dark Matter",
    image:
      "https://raw.githubusercontent.com/muimsd/map-gl-style-switcher/refs/heads/main/public/dark.png",
    styleUrl:
      "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
    description: "Dark theme perfect for striking data visualizations",
  },
];

export const frenchLabelExpression = [
  "coalesce",
  ["get", "name:fr"],
  ["get", "name"],
  ["get", "name_en"],
];

export const frenchLabelLayerPrefixes = [
  "watername_",
  "place_",
  "poi_",
  "roadname_",
  "housenumber",
];

export function applyFrenchLabels(map: Map) {
  const style = map.getStyle();
  style.layers?.forEach((layer) => {
    if (layer.type !== "symbol") return;
    if (
      !frenchLabelLayerPrefixes.some((prefix) => layer.id.startsWith(prefix))
    ) {
      return;
    }
    map.setLayoutProperty(
      layer.id,
      "text-field",
      frenchLabelExpression as never,
    );
  });
}
