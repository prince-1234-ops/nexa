// Your Cloudinary cloud name
const CLOUD_NAME = "p96rkd1n";
const UPLOAD_PRESET = "nexa_media";

// Returns the link to save in your database
async function uploadMedia(client, file) {
  const { data: auth } = await client.auth.getSession();
  if (!auth.session) throw new Error("Please log in first");

  const isVideo = file.type.startsWith("video/");
  if (!isVideo && !file.type.startsWith("image/")) {
    throw new Error("Only photos and videos are allowed");
  }
  const maxMB = isVideo ? 100 : 10;
  if (file.size > maxMB * 1024 * 1024) {
    throw new Error(`File must be ${maxMB} MB or smaller`);
  }

  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${isVideo ? "video" : "image"}/upload`,
    { method: "POST", body: form }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "Upload failed");
  return data.secure_url;
}
