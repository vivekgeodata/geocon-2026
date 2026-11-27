import { SITE_CONFIG, CATEGORY_LABELS } from "@/config/site";
import { PATRONS, ADVISORY_MEMBERS } from "@/data/committees";

export { CATEGORY_LABELS };

export interface InstitutionalLogoItem {
  id: string;
  name: string;
  shortLabel: string;
  subtitle: string;
  src: string;
  group: "organiser" | "funder";
}

export interface ThemeItem {
  number: number;
  title: string;
  accent: "teal" | "navy";
  subThemes: string[];
}

export const CONFERENCE_INFO = {
  shortName: SITE_CONFIG.shortName,
  fullName: SITE_CONFIG.fullName,
  tagline: SITE_CONFIG.tagline,
  heroHeadline: SITE_CONFIG.heroHeadline,
  heroSubheadline: SITE_CONFIG.heroSubheadline,
  organisers: SITE_CONFIG.organisers,
  address: SITE_CONFIG.address,
  email: SITE_CONFIG.contactEmail,
  defaultDeadlineIso: SITE_CONFIG.defaultDeadlineIso,
};

export const INSTITUTIONAL_LOGOS: InstitutionalLogoItem[] = [
  {
    id: "cusat",
    name: "Cochin University of Science and Technology (CUSAT)",
    shortLabel: "CUSAT",
    subtitle: "Kochi",
    src: "/images/logos/cusat.png",
    group: "organiser",
  },
  {
    id: "sms",
    name: "School of Marine Sciences, CUSAT",
    shortLabel: "Marine Sciences",
    subtitle: "CUSAT",
    src: "/images/logos/Marinesciences.jpg",
    group: "organiser",
  },
  {
    id: "dmgg",
    name: "Department of Marine Geology and Geophysics, CUSAT",
    shortLabel: "Marine Geology & Geophysics",
    subtitle: "CUSAT",
    src: "/images/logos/dmgg_cusat.png",
    group: "organiser",
  },
  {
    id: "cusat-ncpor",
    name: "CUSAT-NCPOR Centre for Polar Sciences",
    shortLabel: "CUSAT-NCPOR",
    subtitle: "Polar Sciences",
    src: "/images/logos/cusat_ncpor.jpg",
    group: "organiser",
  },
  {
    id: "ncpor",
    name: "National Centre for Polar and Ocean Research (NCPOR)",
    shortLabel: "NCPOR",
    subtitle: "Goa",
    src: "/images/logos/ncpor.jpg",
    group: "organiser",
  },
  {
    id: "incois",
    name: "Indian National Centre for Ocean Information Services (INCOIS)",
    shortLabel: "INCOIS",
    subtitle: "Hyderabad",
    src: "/images/logos/incois.jpg",
    group: "organiser",
  },
  {
    id: "ncess",
    name: "National Centre for Earth Science Studies (NCESS)",
    shortLabel: "NCESS",
    subtitle: "Thiruvananthapuram",
    src: "/images/logos/ncess.jpg",
    group: "organiser",
  },
  {
    id: "moes",
    name: "Ministry of Earth Sciences (MoES), Government of India",
    shortLabel: "MoES",
    subtitle: "Funded By",
    src: "/images/logos/moes.jpg",
    group: "funder",
  },
  {
    id: "kscste",
    name: "Kerala State Council for Science, Technology and Environment (KSCSTE)",
    shortLabel: "KSCSTE",
    subtitle: "Funded By",
    src: "/images/logos/kscste.jpg",
    group: "funder",
  },
  {
    id: "anrf",
    name: "Anusandhan National Research Foundation (ANRF)",
    shortLabel: "ANRF",
    subtitle: "Funded By",
    src: "/images/logos/anrf.png",
    group: "funder",
  },
];

export const FOCAL_THEMES: ThemeItem[] = [
  {
    number: 1,
    title: "Solid Earth Geosciences and Tectonic Processes",
    accent: "teal",
    subThemes: [
      "Crustal and lithospheric structure, geodynamics and tectonic evolution",
      "Geochronology, geochemistry and petrology",
      "Earthquakes, active tectonics and geohazards",
      "Mineral, hydrocarbon and groundwater exploration",
    ],
  },
  {
    number: 2,
    title: "Marine Geological Processes, Sedimentology and Basin Evolution",
    accent: "navy",
    subThemes: [
      "Seafloor processes, sediment transport and depositional environments",
      "Marine tectonics, continental margins and deep-sea systems",
      "Sedimentary basins, stratigraphy and basin evolution",
      "Submarine landslides, earthquakes and tsunamis",
    ],
  },
  {
    number: 3,
    title: "Geophysics, Geodesy and Earth Observation",
    accent: "teal",
    subThemes: [
      "Marine and near-surface geophysical exploration",
      "Seismic, gravity, magnetic and electromagnetic methods",
      "GNSS, satellite geodesy and crustal deformation",
      "Remote sensing, geophysical imaging, modelling and GIS",
    ],
  },
  {
    number: 4,
    title: "Ocean–Climate–Earth System Interactions",
    accent: "navy",
    subThemes: [
      "Paleoceanography, paleoclimate and marine sedimentary archives",
      "Ocean circulation, climate variability and monsoon–ocean interactions",
      "Sea-level change and coastal–ocean dynamics",
      "Cryosphere–ocean interactions and climate-change impacts",
    ],
  },
  {
    number: 5,
    title: "Marine Sciences and Oceanography",
    accent: "teal",
    subThemes: [
      "Biological oceanography, marine biology and marine ecosystems",
      "Chemical oceanography and marine biogeochemistry",
      "Physical oceanography and ocean dynamics",
      "Marine biodiversity, ecosystem processes and ocean health",
    ],
  },
  {
    number: 6,
    title: "Marine Resources, Exploration and Sustainable Utilisation",
    accent: "navy",
    subThemes: [
      "Offshore mineral, energy and critical mineral resources",
      "Deep-sea resources and gas hydrates",
      "Marine resource assessment and exploration technologies",
      "Sustainable ocean-resource management and the Blue Economy",
    ],
  },
  {
    number: 7,
    title: "Coastal and Marine Environmental Geosciences and Geohazards",
    accent: "teal",
    subThemes: [
      "Coastal erosion, accretion and shoreline dynamics",
      "Coastal vulnerability, marine pollution and sediment quality",
      "Tsunamis, storm surges, coastal flooding and other marine hazards",
      "Blue carbon, coastal ecosystems and climate resilience",
    ],
  },
  {
    number: 8,
    title: "Polar Sciences and Future Frontiers",
    accent: "navy",
    subThemes: [
      "Polar Sciences, Southern Ocean and emerging research frontiers",
      "Artificial intelligence, machine learning and data-driven geosciences",
      "Autonomous underwater vehicles, ocean observation and digital technologies",
      "Indian Ocean geological evolution and Himalayan–Indian Ocean linkages",
    ],
  },
  {
    number: 9,
    title: "Atmospheric Sciences and Climate Processes",
    accent: "teal",
    subThemes: [
      "Atmospheric dynamics, meteorology and climate variability",
      "Monsoon systems, extreme weather events and atmospheric hazards",
      "Atmospheric chemistry, aerosols and air–sea interactions",
      "Satellite meteorology, atmospheric remote sensing and GNSS-based atmospheric studies",
    ],
  },
];

export const ABOUT_COPY = {
  cusat: {
    title: "Cochin University of Science and Technology (CUSAT)",
    body: "Established in 1971 in the historic port city of Kochi, Cochin University of Science and Technology (CUSAT) is a premier public university in Kerala, renowned for its academic excellence and contributions to science, technology, engineering, management and the humanities. Strategically located along the Arabian Sea coast, the University has developed a strong academic and research profile in marine and ocean-related disciplines, integrating quality education, scientific innovation and research addressing national and societal priorities.",
  },
  school: {
    title: "School of Marine Sciences",
    body: "The School of Marine Sciences is one of the oldest and most distinguished academic schools of CUSAT, with a rich legacy of over eight decades in marine education and research. Bringing together diverse disciplines encompassing physical, chemical, biological and geological oceanography, the School provides a vibrant interdisciplinary environment for advanced learning and scientific exploration. Through its postgraduate and doctoral programmes, sponsored research initiatives and collaborations with leading national and international institutions, the School has made significant contributions to marine science and nurtured generations of scientists, researchers and professionals serving across the globe.",
  },
  department: {
    title: "Department of Marine Geology and Geophysics",
    paragraphs: [
      "The Department of Marine Geology and Geophysics is a prominent centre for higher education and research in marine earth sciences. With a focus on understanding the geological and geophysical processes governing the oceans, continental margins and coastal environments, the Department offers postgraduate programmes in Marine Geology and Marine Geophysics, alongside opportunities for doctoral and post-doctoral research.",
      "The Department traces its academic journey to 1976 as a division under School of Marine Sciences, with the commencement of the Master Programme in Marine Geology, followed by the introduction of the Master Programme in Marine Geophysics in 1992 and attained its departmental status in 1996. Over the past five decades, it has evolved into a dynamic centre of interdisciplinary teaching, advanced research and scientific innovation. Its major research interests encompass marine geosciences, coastal and ocean processes, marine mineral resources, geodynamics, geohazards, climate change and ocean–earth interactions. Supported by modern laboratories, advanced analytical and geophysical facilities, externally funded research projects and strong institutional collaborations, the Department continues to contribute to the advancement of marine science and technology.",
    ],
    milestones: [
      { year: "1976", label: "M.Sc. Marine Geology begins", featured: false },
      { year: "1992", label: "M.Sc. Marine Geophysics introduced", featured: false },
      { year: "1996", label: "Attained departmental status", featured: false },
      { year: "2026", label: "Golden Jubilee of M.Sc. Marine Geology", featured: true },
    ],
  },
};

export const GOLDEN_JUBILEE_COPY = {
  heading: "Golden Jubilee Celebrations: GEOCON 2026",
  yearsText: "YEARS OF MARINE GEOLOGY AT CUSAT",
  span: SITE_CONFIG.jubileeYearsSpan,
  story: `The year 2026 marks a significant milestone in the history of the Department, celebrating the Golden Jubilee of its M.Sc. Programme in Marine Geology, which completes fifty years of academic excellence, research accomplishments and contributions to society. Commemorating this landmark occasion, the Department is organizing this Conference ${SITE_CONFIG.shortName}, bringing together eminent scientists, academicians, researchers, industry professionals and young scholars from India and abroad. The conference aims to provide a vibrant platform for sharing scientific knowledge, discussing emerging research frontiers, fostering interdisciplinary perspectives and strengthening national and international collaborations across the broad spectrum of Earth, Ocean and Environmental Sciences.`,
  patrons: PATRONS,
  advisoryCommittee: ADVISORY_MEMBERS,
};

export const ABSTRACT_GUIDELINES = {
  onlineOnlyNote: SITE_CONFIG.abstractSubmissionNote,
  steps: [
    { step: 1, label: "1st line", detail: "Title" },
    { step: 2, label: "2nd line", detail: "Author / Authors' affiliation" },
    { step: 3, label: "3rd line", detail: "Presenting author's e-mail ID" },
    { step: 4, label: "4th line", detail: "Preferred mode of presentation (Oral or Poster)" },
    {
      step: 5,
      label: "5th line onwards",
      detail: `Abstract of about ${SITE_CONFIG.abstractWordGuidelines.target} words`,
    },
  ],
  technicalNote:
    "The Technical Committee shall decide the final scientific programme, as abstracts will be accepted based on merit and content.",
};
