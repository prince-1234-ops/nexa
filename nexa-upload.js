/* NEXA uploads go to Cloudinary.
   Load this file right after supabase.js. */
(function () {
  const CLOUD_NAME = "p96rkd1n";
  const UPLOAD_PRESET = "nexa_media";
  const original = nexaSupabase.storage;
  const links = new Map();

  async function send(file) {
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

  // Your pages still say "upload to nexa-media"; this sends it to Cloudinary
  const storage = {
    from(bucket) {
      const old = original.from(bucket);
      if (bucket !== "nexa-media") return old;
      return {
        async upload(path, file) {
          try {
            links.set(path, await send(file));
            return { data: { path }, error: null };
          } catch (error) {
            return { data: null, error };
          }
        },
        getPublicUrl(path) {
          return links.has(path)
            ? { data: { publicUrl: links.get(path) } }
            : old.getPublicUrl(path);
        },
        remove: (paths) => old.remove(paths),
      };
    },
  };

  Object.defineProperty(nexaSupabase, "storage", {
    configurable: true,
    get: () => storage,
  });
})();
