# Liwa map sources

The map bundled with the app covers the Mezaira’a to Tel Moreeb festival corridor, with shaded regional relief around Al Dhafra. The route is a reference example calculated from mapped roads. Current closures, traffic, access restrictions and driving directions are available from a navigation provider.

## Leaflet

Leaflet 1.9.4 is distributed under the BSD 2-Clause license. The original distribution files and license are included in the leaflet folder. [Upstream release](https://github.com/Leaflet/Leaflet/releases/tag/v1.9.4) · [License](leaflet/LICENSE)

## Streets, land use and geographic names

Map data © OpenStreetMap contributors, available under ODbL 1.0. The simplified coordinates for the local roads, farms, settlement areas and reference route are included in liwa-map.js. Coordinate pairs in the JavaScript asset use latitude followed by longitude. The imagery and hosting service do not receive a website visitor’s GPS location. [OpenStreetMap attribution](https://www.openstreetmap.org/copyright) · [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/)

The local extract covers longitude 53.63° E to 53.92° E and latitude 22.945° N to 23.19° N. It was retrieved on 8 December 2026. [OSM API extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=53.63,22.945,53.92,23.19)

The example route follows OSRM’s driving profile from a road near Mezaira’a to a road by Moreeb Dunes Park. The provider returned 28.3003 km, and the map simplifies the route using a tolerance of five metres. The distance to the route is measured in a straight line. [Source route](https://router.project-osrm.org/route/v1/driving/53.77905,23.1425;53.78578,22.97435?overview=full&geometries=geojson&steps=false) · [Routing service documentation](https://project-osrm.org/docs/v5.24.0/api/)

Reference locations include Mezaira’a, Mezaira’a Fort, Tel Moreeb and Moreeb Dunes Park. [Mezaira’a](https://www.openstreetmap.org/node/6279196242) · [Mezaira’a Fort](https://www.openstreetmap.org/way/310134938) · [Tel Moreeb](https://www.openstreetmap.org/node/655288682) · [Moreeb Dunes Park](https://www.openstreetmap.org/way/451121397)

## Shaded relief

The included WebP relief rasters were rendered from Terrarium elevation tiles accessed on 8 December 2026. Elevation tiles are distributed through AWS Open Data by Mapzen, a Linux Foundation project. Global SRTM and GMTED2010 terrain data are courtesy of the U.S. Geological Survey. The shaded relief is a cartographic rendering of elevation. [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) · [Detailed data credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
