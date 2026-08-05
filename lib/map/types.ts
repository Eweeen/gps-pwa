export interface Step extends GraphHopperHit {
  order: number;
}

export interface GraphHopperGeocodeResponse {
  hits: GraphHopperHit[];
  took: number;
}

export interface GraphHopperHit {
  osm_id: number;
  osm_type: string;
  osm_key: string;
  osm_value: string;
  name: string;
  country: string;
  countrycode?: string;
  city?: string;
  state?: string;
  district?: string;
  postcode?: string;
  street?: string;
  housenumber?: string;
  extent?: number[];
  point: {
    lat: number;
    lng: number;
  };
}

export interface GraphHopperRouteResponse {
  hints: {
    "visited_nodes.sum": number;
    "visited_nodes.average": number;
  };
  info: {
    copyrights: string[];
    took: number;
  };
  paths: GraphHopperPath[];
}

export interface GraphHopperPath {
  distance: number;
  weight: number;
  time: number;
  transfers: number;
  points_encoded: boolean;
  bbox: number[];
  points: {
    type: string;
    coordinates: [number, number][];
  };
  instructions: GraphHopperInstruction[];
  legs: unknown[];
  details: {
    max_speed: GraphHopperSpeedDetail[];
  };
  ascend: number;
  descend: number;
  snapped_waypoints: {
    type: string;
    coordinates: [number, number][];
  };
}

export interface GraphHopperSpeedDetail {
  startIndex: number;
  endIndex: number;
  maxSpeed: number | null;
}

export interface GraphHopperInstruction {
  distance: number;
  text: string;
  time: number;
  interval: [number, number];
  sign: number;
  street_name: string;
  heading?: number;
  last_heading?: number;
}
