import { v2 as cloudinary } from "cloudinary";

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "La configuración de almacenamiento de imágenes está incompleta.",
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudinary;
}

export async function uploadProductImage(file: File): Promise<string> {
  const client = configureCloudinary();
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  return await new Promise<string>((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      { folder: "relojeria-ee/products", resource_type: "image" },
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(new Error("No se pudo subir la imagen del producto."));
          return;
        }
        resolve(result.secure_url);
      },
    );

    stream.end(buffer);
  });
}
