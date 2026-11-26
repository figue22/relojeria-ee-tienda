"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { imagePrepErrorMessage } from "@/lib/image-prep";
import { ImagePrepError, prepareImageFile } from "./prepare-image-file";

type UsePreparedImageInputOptions = {
  maxEdge: number;
  initialUrl?: string | null;
};

export function usePreparedImageInput({
  maxEdge,
  initialUrl = null,
}: UsePreparedImageInputOptions) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialUrl);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];

    setError(null);
    setPreviewUrl(initialUrl);
    setObjectUrl(null);

    if (!file) return;

    setPreparing(true);
    try {
      const prepared = await prepareImageFile(file, { maxEdge });
      const transfer = new DataTransfer();
      transfer.items.add(prepared.file);
      input.files = transfer.files;
      const url = URL.createObjectURL(prepared.file);
      setObjectUrl(url);
      setPreviewUrl(url);
    } catch (cause) {
      input.value = "";
      setError(
        cause instanceof ImagePrepError
          ? cause.message
          : imagePrepErrorMessage("decode-failed"),
      );
    } finally {
      setPreparing(false);
    }
  }

  return {
    inputProps: {
      onChange: handleChange,
      disabled: preparing,
    },
    previewUrl,
    error,
    preparing,
  };
}
