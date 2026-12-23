// Single source of truth for agency facts and listings (CRM-shaped).
// Every value below is taken from the agency's own public Facebook page.

export const AGENCY = {
  name: "Le Coin Immobilier",
  fullName: "Le Coin Immobilier Kélibia",
  motto: "الي يقصد ... يقصد دار كبيرة",
  mottoFr: "Qui vient chez nous vient dans une grande maison.",
  address: "Rue de l'Environnement, Kélibia, Nabeul",
  city: "Kélibia",
  phones: [
    { label: "27 758 357", href: "tel:+21627758357" },
    { label: "27 758 358", href: "tel:+21627758358" },
  ],
  email: "contact@lecoinimmobilier.com",
  facebook: "https://www.facebook.com/leadersimmobilierkelibia/",
  instagram: "https://www.instagram.com/lecoin_immobilier_kelibia/",
  offer: "Facilité de paiement sur 5 ans",
  // Approximate centre of Kélibia: the exact office position is not published.
  office: { lat: 36.8477, lng: 11.0937, approximate: true },
};

export const TYPE_LABELS = {
  appartement: "Appartement",
  villa: "Villa",
  maison: "Maison",
  terrain: "Terrain",
};

export const AREAS = {
  Kerkouane: { lat: 36.9447, lng: 11.0985, label: "Kerkouane" },
  "Kélibia centre": { lat: 36.8477, lng: 11.0937, label: "Kélibia centre" },
};

export const PROPERTIES = [
  {
    reference: "DEMO-001",
    slug: "appartement-kerkouane-106-m2",
    title: "Appartement à 100 m de la plage",
    usage: "vente",
    propertyType: "appartement",
    city: "Kélibia - Kerkouane",
    area: "Kerkouane",
    surface: 106,
    description:
      "Une belle opportunité à saisir à Kerkouane, Kélibia.\nSuperficie : 106 m².\nÀ seulement 100 mètres de la plage : un emplacement idéal pour profiter de la mer et du calme.\nIdéal pour habitation, vacances ou investissement.",
    highlights: ["100 m de la plage", "Habitation, vacances ou investissement"],
    amenities: [],
    images: [1, 2, 3, 4, 5].map((n) => ({
      src: `/assets/img/kerkouane-appartement-${n}.webp`,
      w: 590,
      h: 332,
      alt: [
        "Séjour lumineux avec porte-fenêtre sur la terrasse",
        "Chambre parentale avec placard en bois",
        "Deuxième chambre avec grand placard",
        "Cuisine équipée en bois et plan noir",
        "Salle d'eau en marbre blanc et douche à l'italienne",
      ][n - 1],
    })),
    source: "Facebook, publication du 23 décembre 2026",
  },
  {
    reference: "DEMO-002",
    slug: "villa-piscine-kelibia-226-m2",
    title: "Villa avec piscine au cœur de Kélibia",
    usage: "vente",
    propertyType: "villa",
    city: "Kélibia - Centre",
    area: "Kélibia centre",
    surface: 226,
    rooms: 4,
    roomsNote: "3 chambres + suite parentale",
    parkingSpots: 1,
    description:
      "Villa raffinée aux finitions soignées, dans un quartier calme et proche de toutes les commodités.\n3 chambres et une suite parentale.\nPiscine privée.\nGarage.\nSurface totale : 226 m².\nUne belle occasion pour la vie de famille, le confort et une ambiance raffinée.",
    highlights: ["Piscine privée", "Suite parentale", "Garage"],
    amenities: ["Piscine", "Garage", "Suite parentale"],
    images: [],
    source: "Facebook, publication de décembre 2026 (texte en arabe, traduit)",
  },
];

export const fmtSurface = (m) => `${m.toLocaleString("fr-FR")} m²`;
export const fmtPrice = (p) =>
  p ? `${p.toLocaleString("fr-FR").replace(/\u202f/g, " ")} DT` : "Prix sur demande";
export const typeLabel = (k) => TYPE_LABELS[k] || "Autre";
export const usageLabel = (u) => (u === "location" ? "À louer" : "À vendre");
export const getProperty = (slug) => PROPERTIES.find((p) => p.slug === slug);
