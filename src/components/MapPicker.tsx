import { useState } from "react"
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from "react-native"
import { WebView } from "react-native-webview"
import * as Location from "expo-location"
import { colors } from "../theme"

interface Props {
  lat?: number
  lng?: number
  onSelect: (lat: number, lng: number, alamat: string) => void
}

export default function MapPicker({ lat, lng, onSelect }: Props) {
  const [loadingGPS, setLoadingGPS] = useState(false)
  const [mapLat, setMapLat] = useState(lat ?? -6.2088)
  const [mapLng, setMapLng] = useState(lng ?? 106.8456)

  const htmlMap = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        body { margin: 0; padding: 0; }
        #map { width: 100vw; height: 100vh; }
        #hint {
          position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);
          background: rgba(0,0,0,0.65); color: white; padding: 6px 14px;
          border-radius: 20px; font-size: 12px; z-index: 1000; white-space: nowrap;
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <div id="hint">Ketuk peta untuk pilih lokasi</div>
      <script>
        var map = L.map('map').setView([${mapLat}, ${mapLng}], 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap'
        }).addTo(map);

        var marker = L.marker([${mapLat}, ${mapLng}], { draggable: true }).addTo(map);

        function sendLocation(lat, lng) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ lat, lng }));
        }

        marker.on('dragend', function(e) {
          var pos = e.target.getLatLng();
          sendLocation(pos.lat, pos.lng);
        });

        map.on('click', function(e) {
          marker.setLatLng(e.latlng);
          sendLocation(e.latlng.lat, e.latlng.lng);
        });
      </script>
    </body>
    </html>
  `

  const handleMessage = async (event: any) => {
    try {
      const { lat, lng } = JSON.parse(event.nativeEvent.data)
      setMapLat(lat)
      setMapLng(lng)
      // Reverse geocode
      try {
        const geo = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng })
        const g = geo[0]
        const alamat = [g.street, g.district, g.city, g.region].filter(Boolean).join(", ")
        onSelect(lat, lng, alamat)
      } catch {
        onSelect(lat, lng, "")
      }
    } catch {}
  }

  const handleDetectGPS = async () => {
    setLoadingGPS(true)
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== "granted") {
        Alert.alert("Izin Diperlukan", "Izinkan akses lokasi untuk fitur GPS.")
        return
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
      const { latitude, longitude } = loc.coords
      setMapLat(latitude)
      setMapLng(longitude)
      const geo = await Location.reverseGeocodeAsync({ latitude, longitude })
      const g = geo[0]
      const alamat = [g.street, g.district, g.city, g.region].filter(Boolean).join(", ")
      onSelect(latitude, longitude, alamat)
    } catch {
      Alert.alert("Gagal", "Tidak bisa mendapatkan lokasi GPS.")
    } finally {
      setLoadingGPS(false)
    }
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.gpsBtn} onPress={handleDetectGPS} disabled={loadingGPS}>
        {loadingGPS
          ? <ActivityIndicator color="#ffffff" size="small" />
          : <Text style={styles.gpsBtnText}>📍 Deteksi GPS Otomatis</Text>
        }
      </TouchableOpacity>
      <WebView
        style={styles.map}
        source={{ html: htmlMap }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={["*"]}
      />
      <Text style={styles.hint}>
        {mapLat.toFixed(6)}, {mapLng.toFixed(6)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  map: { height: 240 },
  gpsBtn: {
    backgroundColor: colors.primary, padding: 10,
    alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6,
  },
  gpsBtnText: { color: "#000000", fontWeight: "800", fontSize: 13 },
  hint: { backgroundColor: colors.bg, color: colors.textMuted, fontSize: 11, textAlign: "center", paddingVertical: 6 },
})
