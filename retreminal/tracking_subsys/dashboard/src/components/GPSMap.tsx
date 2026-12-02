import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { MapPin } from "lucide-react";
import { renderToString } from "react-dom/server";

const createLucideIcon = () => {
    const svgString = renderToString(
        <MapPin color="#341c88" size={32} fill="#4f31bd" />
    );

    return L.divIcon({
        html: svgString,
        className: "", // remove default styles
        iconSize: [32, 32],
        iconAnchor: [16, 32], // bottom center
    });
};

export default function GPSMap({ lat, lon }: { lat: number; lon: number }) {
    const icon = createLucideIcon();

    return (
        <MapContainer center={[lat, lon]} zoom={15} style={{ height: "100%", width: "100%" }}>
            <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <Marker position={[lat, lon]} icon={icon}>
                <Popup>Device Location</Popup>
            </Marker>
        </MapContainer>
    );
}