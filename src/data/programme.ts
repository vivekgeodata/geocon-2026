export type ScheduleItemType =
  | "CEREMONY"
  | "PANEL"
  | "PLENARY"
  | "INVITED"
  | "ORAL"
  | "SPECIAL"
  | "BREAK"
  | "CULTURAL";

export interface ScheduleEntry {
  id: string;
  time: string;
  type: ScheduleItemType;
  speaker?: string;
  affiliation?: string;
  title: string;
  venue?: string;
}

export interface TechnicalSessionGroup {
  id: string;
  sessionTitle: string;
  themeLabel?: string;
  venue: string;
  chair?: string;
  coChair?: string;
  items: ScheduleEntry[];
}

export interface PosterEntry {
  no: string;
  presenter: string;
  affiliation?: string;
  title: string;
  theme: string;
}

export interface PosterSessionBlock {
  id: string;
  title: string;
  time: string;
  note?: string;
  venue: string;
  posters: PosterEntry[];
}

export interface DayVenueTrack {
  id: string;
  label: string;
  venue: string;
  blocks: Array<
    | { kind: "item"; item: ScheduleEntry }
    | { kind: "session"; session: TechnicalSessionGroup }
  >;
}

export interface ProgrammeDay {
  id: "day1" | "day2" | "day3";
  dayLabel: string;
  dateLabel: string;
  weekday: string;
  tracks: DayVenueTrack[];
  posterSession?: PosterSessionBlock;
}

export const PROGRAMME_VENUES = [
  "CIFNET Auditorium",
  "School of Marine Sciences (SMS) Auditorium, 4th Floor, Block 1",
  "GIS Lab, Department of Marine Geology & Geophysics, 5th Floor, Block 2",
];

export const PROGRAMME_DAYS: ProgrammeDay[] = [
  {
    id: "day1",
    dayLabel: "Day 1",
    dateLabel: "17 December 2026",
    weekday: "Thursday",
    tracks: [
      {
        id: "day1-main",
        label: "Main Programme",
        venue: "CIFNET Auditorium & SMS Auditorium",
        blocks: [
          {
            kind: "item",
            item: {
              id: "d1-reg",
              time: "08:30 AM",
              type: "CEREMONY",
              title: "Spot Registration",
              venue: "School of Marine Sciences, Academic Block 1",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-inaugural",
              time: "10:00 AM – 11:15 AM",
              type: "CEREMONY",
              title: "Inaugural Ceremony",
              venue: "CIFNET Auditorium",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-hightea",
              time: "11:15 AM – 11:30 AM",
              type: "BREAK",
              title: "High Tea",
              venue: "CIFNET",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-panel",
              time: "11:30 AM – 01:00 PM",
              type: "PANEL",
              speaker: "Panel Discussion",
              title:
                "India's National Missions in Earth System Science and the Blue Economy: Opportunities, Challenges and the Way Forward",
              venue: "CIFNET Auditorium",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-lunch",
              time: "01:00 PM – 02:00 PM",
              type: "BREAK",
              title: "Lunch",
              venue: "School of Marine Sciences",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-plenary-1",
              time: "02:00 PM – 02:45 PM",
              type: "PLENARY",
              speaker: "Dr. Thamban Meloth",
              affiliation: "NCPOR, Goa",
              title: "Exploring the Extremes - India's Frontiers in Polar and Ocean Science",
              venue: "SMS Auditorium, 4th Floor, Block 1",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-plenary-2",
              time: "02:45 PM – 03:30 PM",
              type: "PLENARY",
              speaker: "Prof. (Dr.) Sunil Kumar Singh",
              affiliation: "NIO, Goa",
              title: "Indian Ocean Biogeochemistry in a Changing Climate: Insights from GEOTRACES",
              venue: "SMS Auditorium, 4th Floor, Block 1",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-tea",
              time: "03:30 PM – 03:45 PM",
              type: "BREAK",
              title: "Tea",
              venue: "School of Marine Sciences",
            },
          },
          {
            kind: "session",
            session: {
              id: "ts-1",
              sessionTitle: "Technical Session 1",
              themeLabel: "Theme 1: Solid Earth Geosciences and Tectonic Processes",
              venue: "SMS Auditorium, 4th Floor, Block 1",
              chair: "Dr. Yatheesh Vadakkeyakath, NIO, Goa",
              coChair: "Dr. Sandeep Nelliat, NIRM, Bengaluru",
              items: [
                {
                  id: "ts1-1",
                  time: "03:45 PM – 04:10 PM",
                  type: "INVITED",
                  speaker: "Dr. Yatheesh Vadakkeyakath",
                  affiliation: "NIO, Goa",
                  title: "Tectonic Elements of the Western Continental Shelf–Slope Regions of India Revisited",
                },
                {
                  id: "ts1-2",
                  time: "04:10 PM – 04:35 PM",
                  type: "INVITED",
                  speaker: "Dr. Sandeep Nelliat",
                  affiliation: "NIRM, Bengaluru",
                  title: "Geophysical Investigations for Engineering Projects",
                },
                {
                  id: "ts1-3",
                  time: "04:35 PM – 04:50 PM",
                  type: "ORAL",
                  speaker: "Dr. Ratheesh Kumar R T",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Myth and Geology: Unravelling the Lithospheric Architecture and Tectonic Legacy of Ram Setu and Kumari Kandam",
                },
                {
                  id: "ts1-4",
                  time: "04:50 PM – 05:05 PM",
                  type: "ORAL",
                  speaker: "Anakha S",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Petrogenetic Evolution and Mantle Source Characteristics of the Middle Pleistocene Daikonjima–Ejima Basalts, Southwest Japan",
                },
                {
                  id: "ts1-5",
                  time: "05:05 PM – 05:20 PM",
                  type: "ORAL",
                  speaker: "Shefana Mahin",
                  affiliation: "Department of Geology, University of Kerala, Thiruvananthapuram",
                  title:
                    "Petrographic, Geochemical, and Zircon U-Pb/U-Th Constraints on the Pre-Impact Target Sequence of the Monturaqui Impact Crater, Chile",
                },
              ],
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-cultural",
              time: "06:00 PM – 07:30 PM",
              type: "CULTURAL",
              title: "Cultural Evening",
              venue: "SMS Auditorium, 4th Floor, Block 1",
            },
          },
          {
            kind: "item",
            item: {
              id: "d1-dinner",
              time: "07:30 PM",
              type: "BREAK",
              title: "Dinner",
              venue: "School of Marine Sciences",
            },
          },
        ],
      },
    ],
  },
  {
    id: "day2",
    dayLabel: "Day 2",
    dateLabel: "18 December 2026",
    weekday: "Friday",
    tracks: [
      {
        id: "day2-venue1",
        label: "Venue 1: SMS Auditorium",
        venue: "School of Marine Sciences (SMS) Auditorium, 4th Floor, Block 1",
        blocks: [
          {
            kind: "session",
            session: {
              id: "ts-2",
              sessionTitle: "Technical Session 2",
              themeLabel: "Theme 4: Ocean–Climate–Earth System Interactions",
              venue: "SMS Auditorium, 4th Floor, Block 1",
              chair: "Dr. Reji Srinivas, NCESS, Thiruvananthapuram",
              coChair: "Dr. Linto Alappat, Christ College, Irinjalakuda",
              items: [
                {
                  id: "ts2-1",
                  time: "10:00 AM – 10:30 AM",
                  type: "INVITED",
                  speaker: "Dr. Linto Alappat",
                  affiliation: "Christ College, Irinjalakuda",
                  title:
                    "Terrestrial Records of Quaternary Stratigraphy: Case Studies from the Red Dune (Teri) Sands of South India",
                },
                {
                  id: "ts2-2",
                  time: "10:30 AM – 10:45 AM",
                  type: "ORAL",
                  speaker: "Sarathchandraprasad T",
                  affiliation: "NCPOR, Goa",
                  title:
                    "Palaeo-Polynya Activity and Its Influence on Productivity, Ventilation and Carbon Preservation along the Eastern Antarctic Margin",
                },
                {
                  id: "ts2-3",
                  time: "10:45 AM – 11:00 AM",
                  type: "ORAL",
                  speaker: "Kavya Aravind",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Late Quaternary Paleoceanographic Evolution of the Southern Bay of Bengal: Insights from Productivity, Bottom-Water Oxygenation and Sedimentary Dynamics",
                },
                {
                  id: "ts2-tea",
                  time: "11:00 AM – 11:15 AM",
                  type: "BREAK",
                  title: "Tea",
                  venue: "School of Marine Sciences",
                },
                {
                  id: "ts2-4",
                  time: "11:15 AM – 11:30 AM",
                  type: "ORAL",
                  speaker: "Veena G Viswam",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Late Quaternary Hydrographic Variability and Spatial Heterogeneity in the Northwestern Bay of Bengal over the Last 32,000 Years",
                },
                {
                  id: "ts2-5",
                  time: "11:30 AM – 11:45 AM",
                  type: "ORAL",
                  speaker: "Puja Vijay",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Benthic Foraminiferal Evidence for a Glacial Microrefugium in the Central Equatorial Indian Ocean",
                },
                {
                  id: "ts2-6",
                  time: "11:45 AM – 12:00 PM",
                  type: "ORAL",
                  speaker: "Hridhya M P",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Comparative Evaluation of Carbon Stock, CO₂ Equivalent and Ecological Health Indicators in Selected Mangrove Ecosystems of Kerala",
                },
                {
                  id: "ts2-7",
                  time: "12:00 PM – 12:15 PM",
                  type: "ORAL",
                  speaker: "Dr. Mohammed Noohu Nazeer",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Electron Probe Microanalysis (EPMA) and Mapping of Ostracoda Carapace: A Case Study of Short-Core Samples from Off Visakhapatnam, Bay of Bengal",
                },
              ],
            },
          },
          {
            kind: "session",
            session: {
              id: "ts-4",
              sessionTitle: "Technical Session 4",
              themeLabel: "Theme 8: Polar Sciences and Emerging Frontiers",
              venue: "SMS Auditorium, 4th Floor, Block 1",
              chair: "Dr. Parmanand Sharma, NCPOR, Goa",
              coChair: "Dr. Avinash Kumar, NCPOR, Goa",
              items: [
                {
                  id: "ts4-1",
                  time: "12:15 PM – 12:40 PM",
                  type: "INVITED",
                  speaker: "Dr. Avinash Kumar",
                  affiliation: "NCPOR, Goa",
                  title:
                    "Structural Shifts in Global Sea Ice: Changing Seasonal Coupling Under Polar Amplification",
                },
                {
                  id: "ts4-2",
                  time: "12:40 PM – 01:05 PM",
                  type: "INVITED",
                  speaker: "Dr. Parmanand Sharma",
                  affiliation: "NCPOR, Goa",
                  title:
                    "Beyond Glacier Retreat: The Emerging Threat of Cryosphere-Driven Floods in the Warming Himalaya",
                },
                {
                  id: "ts4-3",
                  time: "01:05 PM – 01:20 PM",
                  type: "ORAL",
                  speaker: "Kirthiga S S",
                  affiliation: "KUFOS, Kochi",
                  title:
                    "Emerging Plastic-Derived Contaminants in Fresh and Marine Aquatic Ecosystems of the Arctic: Microplastic–Phthalate Associations, Environmental Distribution and Ecological Risk Assessment",
                },
              ],
            },
          },
          {
            kind: "item",
            item: {
              id: "d2-v1-lunch",
              time: "01:20 PM – 02:20 PM",
              type: "BREAK",
              title: "Lunch",
              venue: "School of Marine Sciences",
            },
          },
          {
            kind: "item",
            item: {
              id: "d2-v1-special",
              time: "02:20 PM – 02:35 PM",
              type: "SPECIAL",
              speaker: "Dr. Harilal Bhaskar",
              affiliation: "I-STEM, Bengaluru",
              title:
                "National R&D Equipment Sharing, Analytical and Geophysical Laboratory Access, and Institutional Onboarding Across Partner Research Centres",
              venue: "SMS Auditorium, 4th Floor, Block 1",
            },
          },
          {
            kind: "session",
            session: {
              id: "ts-5",
              sessionTitle: "Technical Session 5",
              themeLabel: "Theme 9: AI & ML Technologies in Geosciences",
              venue: "SMS Auditorium, 4th Floor, Block 1",
              chair: "Prof. (Dr.) Girish Gopinath, KUFOS, Kochi",
              coChair: "Dr. C P Priju, CWRDM, Kozhikode",
              items: [
                {
                  id: "ts5-1",
                  time: "02:35 PM – 03:05 PM",
                  type: "INVITED",
                  speaker: "Prof. (Dr.) Girish Gopinath",
                  affiliation: "KUFOS, Kochi",
                  title: "Geospatial AI for Landslide Mapping, Monitoring, and Modelling",
                },
                {
                  id: "ts5-2",
                  time: "03:05 PM – 03:35 PM",
                  type: "INVITED",
                  speaker: "Dr. C P Priju",
                  affiliation: "CWRDM, Kozhikode",
                  title: "Groundwater Environment of Kerala",
                },
                {
                  id: "ts5-3",
                  time: "03:35 PM – 03:50 PM",
                  type: "ORAL",
                  speaker: "Arya Nandakumar",
                  affiliation: "University of Kerala, Thiruvananthapuram",
                  title:
                    "Mapping Lunar Spallation Expanse with CRAYEX: Automated Ejecta Delineation Across Young Rayed Craters",
                },
                {
                  id: "ts5-4",
                  time: "03:50 PM – 04:05 PM",
                  type: "ORAL",
                  speaker: "Moumita Dutta",
                  affiliation: "KUFOS, Kochi",
                  title:
                    "A Multi-Temporal Geospatial and Machine Learning Approach to Mangrove Mapping, Change Detection and Carbon Assessment in Kadalundi, Kerala",
                },
              ],
            },
          },
          {
            kind: "item",
            item: {
              id: "d2-v1-tea",
              time: "04:05 PM – 04:20 PM",
              type: "BREAK",
              title: "Tea",
              venue: "School of Marine Sciences",
            },
          },
        ],
      },
      {
        id: "day2-venue2",
        label: "Venue 2: GIS Lab",
        venue: "GIS Lab, Department of Marine Geology & Geophysics, 5th Floor, Block 2",
        blocks: [
          {
            kind: "session",
            session: {
              id: "ts-3",
              sessionTitle: "Technical Session 3",
              themeLabel: "Theme 5: Marine Sciences, Oceanography and Meteorology",
              venue: "GIS Lab, Department of Marine Geology & Geophysics, 5th Floor, Block 2",
              chair: "Prof. (Dr.) Anu Gopinath, KUFOS, Kochi",
              coChair: "Dr. MSM Vijayan, CSIR-NIDSA, Bengaluru",
              items: [
                {
                  id: "ts3-1",
                  time: "10:00 AM – 10:30 AM",
                  type: "INVITED",
                  speaker: "Prof. (Dr.) Anu Gopinath",
                  affiliation: "KUFOS, Kochi",
                  title:
                    "Chemical Footprints in a Fragile North: Phthalates and Pesticides in Arctic Marine Ecosystem",
                },
                {
                  id: "ts3-2",
                  time: "10:30 AM – 11:00 AM",
                  type: "INVITED",
                  speaker: "Dr. MSM Vijayan",
                  affiliation: "CSIR-NIDSA, Bengaluru",
                  title:
                    "GNSS-Derived Precipitable Water Vapour: Understanding Atmospheric Dynamics and Extreme Weather Events",
                },
                {
                  id: "ts3-tea",
                  time: "11:00 AM – 11:15 AM",
                  type: "BREAK",
                  title: "Tea",
                  venue: "School of Marine Sciences",
                },
                {
                  id: "ts3-3",
                  time: "11:15 AM – 11:45 AM",
                  type: "INVITED",
                  speaker: "Dr. Smitha B.R.",
                  affiliation: "CMLRE, Kochi",
                  title:
                    "Decoding Biological Scattering Patterns for Understanding Marine Ecosystems and Resources",
                },
                {
                  id: "ts3-4",
                  time: "11:45 AM – 12:00 PM",
                  type: "ORAL",
                  speaker: "Dr. Anila Alex",
                  affiliation: "CWRDM, Kozhikode",
                  title:
                    "Spatiotemporal Signatures of Water Vapour Redistribution across the Upper Troposphere and Lower Stratosphere over the Indian Monsoon Region",
                },
                {
                  id: "ts3-5",
                  time: "12:00 PM – 12:15 PM",
                  type: "ORAL",
                  speaker: "Archana M",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Environmental Regulation of Microphytobenthos and Its Potential Role in Blue Carbon Cycling in the Mangrove Sediments of Southwest India",
                },
                {
                  id: "ts3-6",
                  time: "12:15 PM – 12:30 PM",
                  type: "ORAL",
                  speaker: "Mahadev G S",
                  affiliation: "DUK, Thiruvananthapuram",
                  title:
                    "Ocean Chlorophyll and Marine Productivity Variability in the Southeastern Arabian Sea during 2017–2026",
                },
                {
                  id: "ts3-7",
                  time: "12:30 PM – 12:45 PM",
                  type: "ORAL",
                  speaker: "Aashna P S",
                  affiliation: "S N College, Cherthala",
                  title:
                    "Biochemical, Microbiological and Microplastic Assessment of Villorita cyprinoides in Vembanad Lake",
                },
                {
                  id: "ts3-8",
                  time: "12:45 PM – 01:00 PM",
                  type: "ORAL",
                  speaker: "Sreelakshmi M Biju",
                  affiliation: "KUFOS, Kochi",
                  title:
                    "Atmospheric and Topographic Influences on a Fatal Lightning Event over the Windward Side of the Western Ghats",
                },
              ],
            },
          },
          {
            kind: "item",
            item: {
              id: "d2-v2-lunch",
              time: "01:00 PM – 02:20 PM",
              type: "BREAK",
              title: "Lunch",
              venue: "School of Marine Sciences",
            },
          },
          {
            kind: "session",
            session: {
              id: "ts-6",
              sessionTitle: "Technical Session 6",
              themeLabel: "Theme 3: Geophysics, Geodesy and Earth Observation",
              venue: "GIS Lab, Department of Marine Geology & Geophysics, 5th Floor, Block 2",
              chair: "Dr. Tomson J.K., NCESS, Thiruvananthapuram",
              coChair: "Dr. Anil Earnest, CSIR-NIDSA, Bengaluru",
              items: [
                {
                  id: "ts6-1",
                  time: "02:35 PM – 03:05 PM",
                  type: "INVITED",
                  speaker: "Dr. Anil Earnest",
                  affiliation: "CSIR-NIDSA, Bengaluru",
                  title:
                    "Seismotectonics of the Indo-Burmese Arc: Understanding Oblique Subduction, Forearc Buttressing, and Megathrust Earthquake Potential",
                },
                {
                  id: "ts6-2",
                  time: "03:05 PM – 03:35 PM",
                  type: "INVITED",
                  speaker: "Dr. Padma Rao B",
                  affiliation: "NCESS, Thiruvananthapuram",
                  title:
                    "3D Seismic Imaging of the Mantle Transition Zone: Insights into Deep Mantle Dynamics beneath Réunion, the Indian Ocean Geoid Low, and the Indian Subcontinent",
                },
                {
                  id: "ts6-3",
                  time: "03:35 PM – 04:05 PM",
                  type: "INVITED",
                  speaker: "Dr. Y Giri",
                  affiliation: "IIT, Roorkee",
                  title:
                    "Is Nagavali-Vamsadhara Shear Zone a Deep Crustal Boundary? A Geophysical View to Understand Where It Fits in Supercontinent Rodinia",
                },
              ],
            },
          },
          {
            kind: "item",
            item: {
              id: "d2-v2-tea",
              time: "04:05 PM – 04:20 PM",
              type: "BREAK",
              title: "Tea",
              venue: "School of Marine Sciences",
            },
          },
        ],
      },
    ],
    posterSession: {
      id: "poster-session-1",
      title: "Poster Session I",
      time: "04:20 PM – 05:20 PM",
      venue: "School of Marine Sciences, Academic Block 1",
      posters: [
        {
          no: "P1",
          presenter: "Zeba Nezrin F K",
          affiliation: "NCESS, Thiruvananthapuram",
          title:
            "An Integrated Geophysical Investigation on the Crustal Structure and Tectonic Settings of the Western Ghats and Southern Indian Shield",
          theme: "Theme 1",
        },
        {
          no: "P2",
          presenter: "Maheswar A S",
          affiliation: "CUSAT, Kochi",
          title:
            "Geochemical Characterisation of Volcanic Tuff Sediments from the Kutch Region, Gujarat, India",
          theme: "Theme 1",
        },
        {
          no: "P3",
          presenter: "Kuppili Sai Bhagya Sri",
          affiliation: "CSIR-NIDSA, Bengaluru",
          title:
            "Coda Wave Attenuation Analysis for NW Himalayan Region Using Local Earthquakes",
          theme: "Theme 3",
        },
        {
          no: "P4",
          presenter: "Elizabeth Benny",
          affiliation: "CSIR-NIDSA, Bengaluru",
          title:
            "Interseismic Plate Coupling along the Himalayan Megathrust from Three Decades of GNSS Data",
          theme: "Theme 3",
        },
        {
          no: "P5",
          presenter: "Gayathri Deepthi",
          affiliation: "IIG, Navi Mumbai",
          title:
            "Tectonic Deformation of Palghar Region, Maharashtra: Insights from GNSS-Derived Crustal Strain Analysis",
          theme: "Theme 3",
        },
        {
          no: "P6",
          presenter: "Dr. Sandhya Nair",
          affiliation: "VSSC, Thiruvananthapuram",
          title:
            "Diurnal and Seasonal Variability of Atmospheric CO₂ Mixing Ratios and Turbulent Fluxes over a Tropical Coastal Station in Southwest Peninsular India",
          theme: "Theme 4",
        },
        {
          no: "P7",
          presenter: "Fathima M Shaji",
          affiliation: "CUSAT, Kochi",
          title:
            "Radiolarian Diversity and Monsoon-Linked Paleoceanographic Variability in the Western Bay of Bengal",
          theme: "Theme 4",
        },
        {
          no: "P8",
          presenter: "Sumitha Gopalakrishnan",
          affiliation: "CUSAT, Kochi",
          title:
            "Characterization of Indigenous Bacteria with Plastic-Degrading Potential from the Cochin Estuary, Southwest Coast of India",
          theme: "Theme 5",
        },
        {
          no: "P9",
          presenter: "Afnitha K H",
          affiliation: "CUSAT, Kochi",
          title:
            "Haptophytes in Marine Ecosystems: Biogeochemical Significance and Ocean–Climate Interactions",
          theme: "Theme 5",
        },
        {
          no: "P10",
          presenter: "Ragi A S",
          title:
            "Spatial and Pre-Monsoonal Dynamics of Sedimentary Fatty Acid Biomarkers and Bulk Geochemical Parameters in the Cochin Estuary, Southwest Coast of India",
          theme: "Theme 5",
        },
        {
          no: "P11",
          presenter: "Angelin Jiji",
          affiliation: "KUFOS, Kochi",
          title: "Physical Drivers of Arctic Sea Ice Changes",
          theme: "Theme 8",
        },
        {
          no: "P12",
          presenter: "Dilfa C P",
          affiliation: "CSIR-NIDSA, Bengaluru",
          title:
            "Physics-Informed Neural Networks Based Modelling of Crustal Deformation and Interseismic Slip Deficit in the Kashmir Himalaya Using GNSS Observations",
          theme: "Theme 9",
        },
      ],
    },
  },
  {
    id: "day3",
    dayLabel: "Day 3",
    dateLabel: "19 December 2026",
    weekday: "Saturday",
    tracks: [
      {
        id: "day3-main",
        label: "SMS Auditorium",
        venue: "School of Marine Sciences (SMS) Auditorium, 4th Floor, Block 1",
        blocks: [
          {
            kind: "session",
            session: {
              id: "ts-7",
              sessionTitle: "Technical Session 7",
              themeLabel: "Theme 2: Marine Geological Processes, Sedimentology and Basin Evolution",
              venue: "SMS Auditorium, 4th Floor, Block 1",
              chair: "Prof. (Dr.) Baiju K.R., MGU, Kottayam",
              coChair: "Dr. Ajay K. K, Govt. College Kottayam",
              items: [
                {
                  id: "ts7-1",
                  time: "10:00 AM – 10:30 AM",
                  type: "INVITED",
                  speaker: "Dr. Tyson Sebastian",
                  affiliation: "JAIN (Deemed-to-be University), Kochi",
                  title:
                    "Ash Layers in Sediments Constrain Past Volcanic Activity and Magma Evolution at a Submarine Volcano in the Andaman Arc",
                },
                {
                  id: "ts7-2",
                  time: "10:30 AM – 10:45 AM",
                  type: "ORAL",
                  speaker: "Abhimanyu Rajan",
                  affiliation: "NCPOR, Goa",
                  title:
                    "Morphology, Sedimentary Architecture and Evolution of the Cauvery Canyon Channel System, SE Continental Margin of India",
                },
                {
                  id: "ts7-3",
                  time: "10:45 AM – 11:00 AM",
                  type: "ORAL",
                  speaker: "Ashitha K K",
                  affiliation: "NCPOR, Goa",
                  title:
                    "Submarine Canyons and Slope Failures in the Mumbai Offshore Basin: Morphology, Distribution, and Longitudinal Characteristics",
                },
              ],
            },
          },
          {
            kind: "item",
            item: {
              id: "d3-tea-1",
              time: "11:00 AM – 11:15 AM",
              type: "BREAK",
              title: "Tea",
              venue: "School of Marine Sciences (SMS)",
            },
          },
          {
            kind: "session",
            session: {
              id: "ts-8",
              sessionTitle: "Technical Session 8",
              themeLabel:
                "Theme 7 (Coastal and Environmental Geohazards) & Theme 6 (Earth and Marine Resources, Exploration and Sustainable Utilisation) – Combined",
              venue: "SMS Auditorium, 4th Floor, Block 1",
              chair: "Prof. (Dr.) Aneesh A U, Govt. College Kottayam",
              coChair: "Dr. Tyson Sebastian, JAIN, Kochi",
              items: [
                {
                  id: "ts8-1",
                  time: "11:15 AM – 11:45 AM",
                  type: "INVITED",
                  speaker: "Prof. (Dr.) V. J. Rajesh",
                  affiliation: "IIST, Thiruvananthapuram",
                  title: "Significance of Terrestrial Analogues for Planetary Exploration",
                },
                {
                  id: "ts8-2",
                  time: "11:45 AM – 12:15 PM",
                  type: "INVITED",
                  speaker: "Prof. (Dr.) E. Shaji",
                  affiliation: "University of Kerala, Thiruvananthapuram",
                  title: "Medical Geology: A Burgeoning Earth Science",
                },
                {
                  id: "ts8-3",
                  time: "12:15 PM – 12:45 PM",
                  type: "INVITED",
                  speaker: "Dr. Sajinkumar K.S.",
                  affiliation: "University of Kerala, Thiruvananthapuram",
                  title: "Landslides as Drivers of Landscape Evolution in the Western Ghats, India",
                },
                {
                  id: "ts8-lunch",
                  time: "12:45 PM – 01:45 PM",
                  type: "BREAK",
                  title: "Lunch",
                  venue: "School of Marine Sciences",
                },
                {
                  id: "ts8-4",
                  time: "01:45 PM – 02:00 PM",
                  type: "ORAL",
                  speaker: "Hanse Antony",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Ecological Risk Assessment of Heavy Metal Contamination in Cochin Estuarine System, Southwest Coast of India",
                },
                {
                  id: "ts8-5",
                  time: "02:00 PM – 02:15 PM",
                  type: "ORAL",
                  speaker: "Deepak Sankar N",
                  affiliation: "CUSAT, Kochi",
                  title:
                    "Spatiotemporal Assessment of Mercury (Hg) Contamination and Enrichment in Surface Sediments of the Cochin Estuarine System, India",
                },
                {
                  id: "ts8-6",
                  time: "02:15 PM – 02:30 PM",
                  type: "ORAL",
                  speaker: "Krishna Priya V K",
                  affiliation: "Department of Geology, University of Kerala, Thiruvananthapuram",
                  title:
                    "A Distributed Hydrological Modelling Approach (ZOODRM_LS) to Inform Landslide Assessment in the Western Ghats",
                },
                {
                  id: "ts8-7",
                  time: "02:30 PM – 02:45 PM",
                  type: "ORAL",
                  speaker: "Sayoojya G",
                  affiliation: "S N College, Cherthala",
                  title:
                    "Seasonal and Spatial Dynamics of Gut Microflora and Antimicrobial Resistance in Pseudetroplus maculatus from Vembanad Lake, India",
                },
                {
                  id: "ts8-8",
                  time: "02:45 PM – 03:00 PM",
                  type: "ORAL",
                  speaker: "Neetha Philomina Britto",
                  affiliation: "S N College, Cherthala",
                  title:
                    "Assessment of Microplastic Contamination in Penaeus indicus from Selected Stations of Vembanad Lake, Kerala",
                },
              ],
            },
          },
          {
            kind: "item",
            item: {
              id: "d3-valedictory",
              time: "03:00 PM – 04:00 PM",
              type: "CEREMONY",
              title: "Valedictory Function",
              venue: "SMS Auditorium, 4th Floor, Block 1",
            },
          },
          {
            kind: "item",
            item: {
              id: "d3-tea-2",
              time: "04:00 PM – 04:15 PM",
              type: "BREAK",
              title: "Tea",
              venue: "School of Marine Sciences",
            },
          },
        ],
      },
    ],
    posterSession: {
      id: "poster-session-2",
      title: "Poster Session II",
      time: "11:15 AM – 12:45 PM",
      note: "Parallel to Technical Session 8",
      venue: "School of Marine Sciences, Academic Block 1",
      posters: [
        {
          no: "P13",
          presenter: "Adithya K",
          affiliation: "NCPOR, Goa",
          title:
            "Delineating the Acoustic Basement and Associated Structures along the Southwestern Continental Margin of India",
          theme: "Theme 2",
        },
        {
          no: "P14",
          presenter: "Kumar Rajnish",
          affiliation: "IIST, Thiruvananthapuram",
          title:
            "Between the Lava Flows: Contrasting Mineralogical Evolution of Rajmahal Intertrappean Beds",
          theme: "Theme 2",
        },
        {
          no: "P15",
          presenter: "Libiya M Varghese",
          affiliation: "IIST, Thiruvananthapuram",
          title:
            "Multiple Sulfur Isotopes in Concretions: Implications for Intracellular Processing, Diffusion Limitation and Redox Changes in the Neogene Cheruvathur Formation, Southern India",
          theme: "Theme 2",
        },
        {
          no: "P16",
          presenter: "Shinde Dhiraj Suresh",
          affiliation: "Bharathidasan University, Tiruchirappalli",
          title:
            "Biogeochemical Contrasts in Inner Continental Shelf Sediments from off Kerala (Arabian Sea) and off Tamil Nadu (Bay of Bengal): Terrigenous Control versus Productivity-Driven Regimes",
          theme: "Theme 2",
        },
        {
          no: "P17",
          presenter: "Fabidha P K",
          affiliation: "CUSAT, Kochi",
          title:
            "Comprehensive Evaluation of Antimicrobial, Antioxidant, Antibiofilm and Cytotoxic Activities of Moringa oleifera Leaf Extracts: Comparative Analysis of Leaf Maturity and Extraction Solvents",
          theme: "Theme 6",
        },
        {
          no: "P18",
          presenter: "Sreehari S",
          affiliation: "Department of Marine Geology and Geophysics, CUSAT, Kochi",
          title:
            "Implications of Foraminifera Test Chemistry and Sediment Characteristics on Environmental Anomalies from Munambam to Kuzhupilly Beach, Ernakulam",
          theme: "Theme 7",
        },
      ],
    },
  },
];
