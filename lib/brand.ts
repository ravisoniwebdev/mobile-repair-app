export const brand = {
  name: "Buzzmeeh",
  phone: "8010969696",
  whatsapp: "919318402450",
  email: "support@buzzmeeh.com",
  hours: "10 AM to 7 PM daily",
};

export const waLink = (text: string) =>
  `https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(text)}`;

export const cutout = "/phone/1-cutout.webp";
export const images = [
  "/phone/1-cracked.png",
  "/phone/2-opened.png",
  "/phone/3-repaired.png",
] as const;
export const masks = "/phone/masks.png";
