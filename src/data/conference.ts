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
      "Active tectonics, Earthquakes and landslides",
      "Geological evolution of Indian Ocean",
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
      "Submarine landslides and Tsunamis",
    ],
  },
  {
    number: 3,
    title: "Geophysics, Geodesy and Earth Observation",
    accent: "teal",
    subThemes: [
      "Marine and near-surface geophysical exploration",
      "Satellite geodesy and crustal deformation studies",
      "Geophysical imaging and modelling",
      "Groundwater geology & geophysics",
    ],
  },
  {
    number: 4,
    title: "Ocean–Climate–Earth System Interactions",
    accent: "navy",
    subThemes: [
      "Palaeoceanography & Paleoclimate studies",
      "Ocean circulation, Climate variability and Monsoon–Ocean interactions",
      "Sea-level change and Coastal–Ocean dynamics",
      "Marine Heat Waves and Climate Change",
    ],
  },
  {
    number: 5,
    title: "Marine Sciences and Oceanography & Meteorology",
    accent: "teal",
    subThemes: [
      "Physical oceanography and ocean dynamics",
      "Chemical oceanography and marine biogeochemistry",
      "Biological oceanography, marine biology and marine ecosystems",
      "Atmospheric Sciences and Climate Processes",
    ],
  },
  {
    number: 6,
    title: "Earth and Marine Resources, Exploration and Sustainable Utilisation",
    accent: "navy",
    subThemes: [
      "Mineral and Hydrocarbon explorations",
      "Offshore and deep-sea mineral and energy resources, Critical minerals and Gas hydrates",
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
      "Storm surges, coastal flooding and other coastal hazards",
      "Blue carbon, Coastal ecosystems and Climate resilience",
    ],
  },
  {
    number: 8,
    title: "Polar Sciences and Emerging Frontiers",
    accent: "navy",
    subThemes: [
      "Polar geodynamics, Tectonics & Geophysical processes",
      "Polar Climate Change, Glaciology & Cryosphere Dynamics",
      "Polar oceanography and Ecosystem Dynamics",
      "Polar research and Earth-atmosphere interactions",
    ],
  },
  {
    number: 9,
    title: "AI & ML Technologies in Geosciences",
    accent: "teal",
    subThemes: [
      "AI & ML for Geohazard Assessment and Early Warning",
      "AI & ML in Geophysical Data Processing and Interpretation",
      "AI-driven Earth observation, Remote Sensing and Geospatial Modelling",
      "Deep learning and Data Analytics for Earth System Modelling",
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
      {
        year: "1976",
        label: "Master’s Programme in Marine Geology established under School of Marine Sciences",
        featured: false,
      },
      {
        year: "1992",
        label: "Master’s Programme in Marine Geophysics Introduced",
        featured: false,
      },
      { year: "1996", label: "Attained Departmental Status", featured: false },
      { year: "2026", label: "Golden Jubilee of M.Sc. Marine Geology", featured: true },
    ],
  },
};

export const GOLDEN_JUBILEE_COPY = {
  heading: "Golden Jubilee Celebrations and GEOCON-2026",
  yearsText: "YEARS OF MARINE GEOLOGY AT CUSAT",
  span: SITE_CONFIG.jubileeYearsSpan,
  bannerSrc: "/images/golden-jubilee.jpg",
  bannerAlt:
    "Golden Jubilee curtain raiser ceremony on 30th January 2026 at the Department of Marine Geology and Geophysics, CUSAT",
  story: `The year 2026 marks a significant milestone in the history of the Department, celebrating the Golden Jubilee of its M.Sc. Programme in Marine Geology, which completes fifty years of academic excellence, research accomplishments and contributions to society. The Golden Jubilee celebrations began with a curtain raiser ceremony on 30th January 2026, formally inaugurated by Prof. K. T. Damodaran, the founding Head of the Department of Marine Geology and Geophysics and former Director of the School of Marine Sciences. As the culmination of this year-long celebration of the 50th anniversary, the Department is organizing ${SITE_CONFIG.shortName}, bringing together eminent scientists, academicians, researchers, industry professionals and young scholars from India and abroad. The conference aims to provide a vibrant platform for sharing scientific knowledge, discussing emerging research frontiers, fostering interdisciplinary perspectives and strengthening national and international collaborations across the broad spectrum of Earth, Ocean and Environmental Sciences.`,
  patrons: PATRONS,
  advisoryCommittee: ADVISORY_MEMBERS,
};

export const ABSTRACT_GUIDELINES = {
  onlineOnlyNote: SITE_CONFIG.abstractSubmissionNote,
  lockPolicyNote: SITE_CONFIG.submissionLockedMessage,
  steps: [
    { step: 1, label: "Title", detail: "Concise scientific title (10–250 characters)" },
    {
      step: 2,
      label: "Affiliations",
      detail: "Department / Division (optional) and Institution / Organisation, numbered 1–6",
    },
    {
      step: 3,
      label: "Authors",
      detail: "Up to 10 authors linked by affiliation number, with one corresponding author selected",
    },
    { step: 4, label: "Corresponding Email", detail: "Corresponding author's e-mail ID" },
    { step: 5, label: "Presentation Mode", detail: "Oral or Poster" },
    {
      step: 6,
      label: "Abstract Text",
      detail: `Plain text of about ${SITE_CONFIG.abstractWordGuidelines.target} words (max ${SITE_CONFIG.abstractWordGuidelines.hardLimit} words)`,
    },
    { step: 7, label: "Keywords", detail: "3 to 6 comma-separated keywords" },
  ],
  technicalNote:
    "The Technical Committee shall decide the final scientific programme, as abstracts will be accepted based on merit and content.",
};

export const ABOUT_KOCHI = {
  title: "About Kochi — Queen of the Arabian Sea",
  subtitle: "Host City · Ernakulam, Keralam",
  imageSrc: "/images/about-kochi.jpeg",
  imageAlt: "Marine Drive walkway along the Kochi backwaters in Ernakulam, Kerala",
  paragraphs: [
    "Kochi, popularly known as Cochin, is one of the most prominent and beautiful cities in Kerala, situated along the southwest coast of India bordering the Arabian Sea. Often referred to as the Queen of the Arabian Sea, Kochi has a long history of maritime trade, cultural exchange, and international connections. Its natural harbour made it an important trading destination for merchants from China, Arabia, Europe, and other regions. The city is famous for its historical landmarks, including Fort Kochi, Mattancherry Palace, St. Francis Church, and the iconic Chinese fishing nets. Kochi is also known for its beautiful backwaters, islands, beaches, and vibrant cultural traditions.",
    "Apart from its historical significance, Kochi has developed into a major commercial and industrial centre in South India. It is home to important institutions and facilities such as Cochin Port, Cochin Shipyard, Infopark, and SmartCity Kochi. The city also plays a significant role in marine research, fisheries, shipping, tourism, and international trade. Kochi has excellent connectivity through roadways, railways, waterways, and Cochin International Airport. With its combination of natural beauty, historical importance, modern infrastructure, and educational opportunities, Kochi stands as one of Kerala's most significant urban centres.",
  ],
  connectivity: [
    {
      mode: "Air",
      detail: "Cochin International Airport (COK) — ~30 km, world's first fully solar-powered airport",
    },
    {
      mode: "Rail",
      detail: "Ernakulam Junction (ERS) & Ernakulam Town (ERN) — major national rail terminals",
    },
    {
      mode: "Local Transit",
      detail: "Kochi Metro, Kochi Water Metro, ferries, and city road network (NH 66 & NH 544)",
    },
  ],
};
