"use client";

import { useCallback, useEffect, useState } from "react";
import type { LatLng } from "@/shared/lib/geo";

export type LocationStatus = "idle" | "loading" | "granted" | "denied" | "error";

export function useUserLocation(autoTrack = true) {
  const [location, setLocation] = useState<LatLng | null>(null);
  const [status, setStatus] = useState<LocationStatus>(
    autoTrack ? "loading" : "idle",
  );

  const pickLocation = useCallback((coords: LatLng) => {
    setLocation(coords);
    setStatus("granted");
  }, []);

  const requestLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("error");
      return;
    }

    setStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus("granted");
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus("denied");
          return;
        }
        // Fallback ke akurasi standar jika GPS high-accuracy timeout/unavailable
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setStatus("granted");
          },
          (fallbackErr) => {
            setStatus(
              fallbackErr.code === fallbackErr.PERMISSION_DENIED ? "denied" : "error",
            );
          },
          { enableHighAccuracy: false, maximumAge: 300_000, timeout: 12_000 },
        );
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 6_000 },
    );
  }, []);

  useEffect(() => {
    if (!autoTrack) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("error");
      return;
    }

    let cancelled = false;
    requestLocation();

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (cancelled) return;
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus("granted");
      },
      (err) => {
        if (cancelled) return;
        if (err.code === err.PERMISSION_DENIED) {
          setStatus("denied");
        }
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 },
    );

    return () => {
      cancelled = true;
      navigator.geolocation.clearWatch(watchId);
    };
  }, [autoTrack, requestLocation]);

  return { location, setLocation: pickLocation, status, requestLocation };
}
