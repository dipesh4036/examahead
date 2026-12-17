"use client";

import * as React from "react";
import {
  completeUploadReservation,
  initiateUploadReservation,
  MaterialsApiClientError,
  putFileToSignedUrl,
  type InitiateUploadInput,
} from "@/features/materials/api-client";

export type UploadPhase =
  | "idle"
  | "reserving"
  | "uploading"
  | "completing"
  | "quarantined"
  | "error";

export function useMaterialUpload() {
  const [phase, setPhase] = React.useState<UploadPhase>("idle");
  const [progress, setProgress] = React.useState(0);
  const [errorCode, setErrorCode] = React.useState<string | null>(null);
  const [reservationId, setReservationId] = React.useState<string | null>(null);
  const [resultMaterialId, setResultMaterialId] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const idempotencyKeyRef = React.useRef<string>(crypto.randomUUID());

  const isActive =
    phase === "reserving" || phase === "uploading" || phase === "completing";

  React.useEffect(() => {
    if (!isActive) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isActive]);

  const startUpload = React.useCallback(
    async (
      payload: Omit<InitiateUploadInput, "idempotencyKey">,
      file: File
    ) => {
      setErrorCode(null);
      setProgress(0);
      setResultMaterialId(null);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        setPhase("reserving");
        const reserved = await initiateUploadReservation({
          ...payload,
          idempotencyKey: idempotencyKeyRef.current,
        });
        setReservationId(reserved.reservationId);

        setPhase("uploading");
        await putFileToSignedUrl({
          url: reserved.upload.url,
          headers: reserved.upload.headers,
          file,
          signal: controller.signal,
          onProgress: setProgress,
        });

        setPhase("completing");
        const completed = await completeUploadReservation(reserved.reservationId);
        setResultMaterialId(completed.materialId);
        setPhase("quarantined");
      } catch (err) {
        if (err instanceof MaterialsApiClientError) {
          setErrorCode(err.code);
        } else {
          setErrorCode("INTERNAL_ERROR");
        }
        setPhase("error");
      } finally {
        abortRef.current = null;
      }
    },
    []
  );

  const retryCompletion = React.useCallback(async () => {
    if (!reservationId) return;
    setErrorCode(null);
    setPhase("completing");
    try {
      const completed = await completeUploadReservation(reservationId);
      setResultMaterialId(completed.materialId);
      setPhase("quarantined");
    } catch (err) {
      if (err instanceof MaterialsApiClientError) {
        setErrorCode(err.code);
      } else {
        setErrorCode("INTERNAL_ERROR");
      }
      setPhase("error");
    }
  }, [reservationId]);

  const cancelUpload = React.useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const resetAttempt = React.useCallback(() => {
    abortRef.current?.abort();
    idempotencyKeyRef.current = crypto.randomUUID();
    setPhase("idle");
    setProgress(0);
    setErrorCode(null);
    setReservationId(null);
    setResultMaterialId(null);
  }, []);

  return {
    phase,
    progress,
    errorCode,
    reservationId,
    resultMaterialId,
    isActive,
    startUpload,
    retryCompletion,
    cancelUpload,
    resetAttempt,
  };
}
