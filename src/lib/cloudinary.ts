const envMeta =
  typeof import.meta !== "undefined" && import.meta.env
    ? (import.meta.env as Record<string, string | undefined>)
    : {};

const envProc =
  typeof process !== "undefined" && process.env
    ? process.env
    : ({} as Record<string, string | undefined>);

export const CLOUDINARY_CLOUD_NAME =
  envMeta.VITE_CLOUDINARY_CLOUD_NAME || envProc.CLOUDINARY_CLOUD_NAME || "fnkmvw8y";

export const CLOUDINARY_UPLOAD_PRESET =
  envMeta.VITE_CLOUDINARY_UPLOAD_PRESET || envProc.CLOUDINARY_UPLOAD_PRESET || "DEV_CREATIVE_WORKS";

export type CloudinaryUploadResult = {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
};

type CloudinaryApiResponse = {
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
  error?: { message?: string };
};

async function postCloudinaryImage(formData: FormData): Promise<CloudinaryUploadResult> {
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  const payload = (await res.json().catch(() => ({}))) as CloudinaryApiResponse;
  if (!res.ok || !payload.secure_url) {
    throw new Error(payload.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id || "",
    width: payload.width,
    height: payload.height,
  };
}

/** Upload a browser File/Blob directly to Cloudinary using the unsigned upload preset. */
export async function uploadImageToCloudinary(
  file: File | Blob,
  filename?: string,
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  if (filename && !(file instanceof File)) {
    formData.append("file", file, filename);
  } else {
    formData.append("file", file);
  }
  return postCloudinaryImage(formData);
}

/** Upload a base64-encoded image to Cloudinary (server fallback for adminUploadFile). */
export async function uploadBase64ImageToCloudinary(
  dataBase64: string,
  contentType: string,
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append("file", `data:${contentType || "image/png"};base64,${dataBase64}`);
  return postCloudinaryImage(formData);
}
