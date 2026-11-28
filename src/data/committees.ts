export interface CommitteeMember {
  name: string;
  designation?: string;
}

export interface LocalOrganisingSubGroup {
  role: string;
  members: CommitteeMember[];
}

export interface CommitteeGroup {
  id: string;
  title: string;
  subtitle?: string;
  members: CommitteeMember[];
}

export const PATRONS: CommitteeMember[] = [
  {
    name: "Dr. T. Srinivasa Kumar",
    designation: "Secretary, MoES, New Delhi",
  },
  {
    name: "Sr. Prof. (Dr.) M. Junaid Bushiri",
    designation: "Vice Chancellor, CUSAT, Kochi",
  },
];

export const ADVISORY_MEMBERS: CommitteeMember[] = [
  { name: "Dr. Thamban Meloth", designation: "Director, NCPOR, Goa" },
  { name: "Dr. T. M. Balakrishnan Nair", designation: "Director, INCOIS, Hyderabad" },
  { name: "Prof. (Dr.) N.V. Chalapathi Rao", designation: "Director, NCESS, Trivandrum" },
  { name: "Prof. (Dr.) Sunil Kumar Singh", designation: "Director, NIO, Goa" },
  { name: "Dr. Prakash Kumar", designation: "Director, NGRI, Hyderabad" },
  { name: "Dr. V. M. Tiwari", designation: "Director, NEIST, Jorhat" },
  { name: "Dr. M. Ram Mohan", designation: "Director, WIHG, Dehradun" },
  { name: "Prof. (Dr.) A. P. Dimri", designation: "Director, IIG, Mumbai" },
  { name: "Prof. Dr. A. Biju Kumar", designation: "Vice Chancellor, KUFOS, Kochi" },
  { name: "Prof. (Dr.) M. Radhakrishna", designation: "IIT-Bombay, Mumbai" },
  { name: "Prof. (Dr.) A. D. Singh", designation: "BHU, Varanasi" },
  { name: "Dr. Jagvir Singh", designation: "Scientist G, MoES, New Delhi" },
  { name: "Dr. R. S. Maheskumar", designation: "Director, CMLRE, Kochi" },
  { name: "Dr. K. K. Ramachandran", designation: "Executive Vice President, KSCSTE, Trivandrum" },
  { name: "Dr. P. Harinarayanan", designation: "Member Secretary, KSCSTE, Trivandrum" },
  { name: "Prof. (Dr.) C. P. Rajendran", designation: "NIAS, Bangalore" },
  { name: "Prof. (Dr.) Kusala Rajendran", designation: "IISc, Bangalore" },
  { name: "Dr. Ambili", designation: "DDG, GSI, Trivandrum" },
  { name: "Dr. Harigovind P. C.", designation: "Registrar, CUSAT, Kochi" },
  {
    name: "Prof. (Dr.) S. Bijoy Nandan",
    designation: "Dean, Faculty of Marine Sciences, CUSAT, Kochi",
  },
  {
    name: "Prof. (Dr.) K. Satheesan",
    designation: "Director, School of Marine Sciences, CUSAT, Kochi",
  },
  {
    name: "Prof. (Dr.) A. A. Mohamed Hatha",
    designation: "Former Director, School of Marine Sciences, CUSAT",
  },
  {
    name: "Prof. (Dr.) K. T. Damodaran",
    designation: "Former Director, School of Marine Sciences, CUSAT",
  },
  {
    name: "Prof. (Dr.) P. Seralathan",
    designation: "Former Director, School of Marine Sciences, CUSAT",
  },
  {
    name: "Prof. (Dr.) K Sajan",
    designation: "Former Director, School of Marine Sciences, CUSAT",
  },
  {
    name: "Prof. (Dr.) S. Rajendran",
    designation: "Former Professor, Dept. of Marine Geology & Geophysics, CUSAT",
  },
  {
    name: "Prof. (Dr.) A. C. Narayana",
    designation: "Former Professor, Dept. of Marine Geology & Geophysics, CUSAT",
  },
  {
    name: "Prof. (Dr.) C. G. Nambiar",
    designation: "Former Professor, Dept. of Marine Geology & Geophysics, CUSAT",
  },
];

export const LOCAL_ORGANISING_COMMITTEE: LocalOrganisingSubGroup[] = [
  {
    role: "Convenor",
    members: [{ name: "Prof. (Dr.) Sunil P.S.", designation: "Convenor" }],
  },
  {
    role: "Secretary",
    members: [{ name: "Dr. Naveen P.U.", designation: "Secretary" }],
  },
  {
    role: "Co-Conveners",
    members: [
      { name: "Dr. Joji V.S.", designation: "Co-Convener" },
      { name: "Dr. Ajayakumar P.", designation: "Co-Convener" },
      { name: "Dr. N.R. Nisha", designation: "Co-Convener" },
    ],
  },
  {
    role: "Members",
    members: [
      { name: "Dr. Ratheesh Kumar R.T.", designation: "Member" },
      { name: "Dr. Amaldev T.", designation: "Member" },
      { name: "Dr. Honey H. Das", designation: "Member" },
      { name: "Dr. Selvia Kuriakose", designation: "Member" },
      { name: "Dr. Mohammed Noohu Nazeer", designation: "Member" },
    ],
  },
];

export const COMMITTEE_GROUPS: CommitteeGroup[] = [
  {
    id: "patrons",
    title: "Patrons",
    subtitle: "Chief institutional leadership patronising GEOCON-2026.",
    members: PATRONS,
  },
  {
    id: "advisory",
    title: "Advisory Committee",
    subtitle: "Eminent earth, ocean, polar, and academic leaders across India.",
    members: ADVISORY_MEMBERS,
  },
];

export function getMemberInitials(name: string): string {
  const cleaned = name
    .replace(/(\(Dr\.?\)|\b(?:Sr|Prof|Dr)\.?)\s*/gi, "")
    .trim();
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "GC";
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}
