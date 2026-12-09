export interface GovernmentScheme {
  id: string;
  name: string;
  shortName: string;
  ministry: string;
  category: 'Income Support' | 'Crop Insurance' | 'Market Access' | 'Soil Health' | 'Credit' | 'Irrigation & Solar' | 'Organic Farming';
  benefitSummary: string;
  eligibility: string[];
  documentsRequired: string[];
  officialUrl: string;
  sourceLabel: string;
  lastVerified: string;
}

export const GOVERNMENT_SCHEMES: GovernmentScheme[] = [
  {
    id: 'pm-kisan',
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    shortName: 'PM-KISAN',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Income Support',
    benefitSummary: 'Direct income support of ₹6,000 per year in three equal installments of ₹2,000 every four months directly to bank accounts.',
    eligibility: [
      'All landholding farmer families with cultivable landholding in their names (subject to institutional/tax exclusion criteria).',
      'Mandatory Aadhaar e-KYC and land seeding verification.',
    ],
    documentsRequired: ['Aadhaar Card', 'Land Ownership Records (Khata/Khasra)', 'Bank Passbook (Aadhaar-seeded)'],
    officialUrl: 'https://pmkisan.gov.in/',
    sourceLabel: 'pmkisan.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'pmfby',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    shortName: 'PMFBY',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Crop Insurance',
    benefitSummary: 'Comprehensive crop insurance against natural calamities, pests, and diseases with capped farmer premiums: 2% for Kharif, 1.5% for Rabi, and 5% for commercial/horticultural crops.',
    eligibility: [
      'All farmers (including sharecroppers and tenant farmers) growing notified crops in notified areas.',
      'Optional for both loanee and non-loanee farmers.',
    ],
    documentsRequired: ['Aadhaar Card', 'Land Records / Tenancy Agreement', 'Sowing Certificate', 'Bank Account Details'],
    officialUrl: 'https://pmfby.gov.in/',
    sourceLabel: 'pmfby.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'enam',
    name: 'National Agriculture Market (e-NAM)',
    shortName: 'e-NAM',
    ministry: 'Ministry of Agriculture & Farmers Welfare (SFAC)',
    category: 'Market Access',
    benefitSummary: 'Pan-India electronic trading portal linking existing APMC mandis for transparent price discovery, quality assaying, and direct online payment.',
    eligibility: [
      'Any farmer registered with an e-NAM integrated APMC mandi.',
      'FPOs (Farmer Producer Organizations) and licensed traders.',
    ],
    documentsRequired: ['Aadhaar Card / Voter ID', 'Bank Account & IFSC', 'Mobile Number for OTP Registration'],
    officialUrl: 'https://www.enam.gov.in/',
    sourceLabel: 'enam.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'shc',
    name: 'Soil Health Card (SHC) Scheme',
    shortName: 'Soil Health Card',
    ministry: 'Department of Agriculture & Farmers Welfare',
    category: 'Soil Health',
    benefitSummary: 'Provides soil nutrient status across 12 parameters (N, P, K, S, Zn, Fe, Cu, Mn, B, pH, EC, OC) and crop-wise fertilizer dosage recommendations every 2 years.',
    eligibility: [
      'All farmers across India can submit soil samples via state agriculture departments or Krishi Vigyan Kendras (KVK).',
    ],
    documentsRequired: ['Aadhaar Card', 'Farm Plot / Survey Number'],
    officialUrl: 'https://soilhealth.dac.gov.in/',
    sourceLabel: 'soilhealth.dac.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card (KCC) & Modified Interest Subvention',
    shortName: 'Kisan Credit Card',
    ministry: 'Department of Financial Services & Ministry of Agriculture',
    category: 'Credit',
    benefitSummary: 'Timely short-term crop credit up to ₹3 lakh with interest subvention (effective 4% p.a. on prompt repayment) covering cultivation, post-harvest, and allied activities.',
    eligibility: [
      'Individual/joint owner-cultivators, tenant farmers, oral lessees, and SHGs/JLGs.',
      'Fisheries and animal husbandry farmers are also covered.',
    ],
    documentsRequired: ['Application Form', 'Identity & Address Proof (Aadhaar/PAN)', 'Land Records / Lease Proof', 'Passport Photo'],
    officialUrl: 'https://www.myscheme.gov.in/schemes/kcc',
    sourceLabel: 'myscheme.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'pm-kusum',
    name: 'Pradhan Mantri Kisan Urja Suraksha evam Utthaan Mahabhiyan (PM-KUSUM)',
    shortName: 'PM-KUSUM',
    ministry: 'Ministry of New and Renewable Energy (MNRE)',
    category: 'Irrigation & Solar',
    benefitSummary: 'Subsidized standalone solar agricultural pumps (Component B) and solarization of existing grid-connected pumps (Component C) with central + state subsidy support.',
    eligibility: [
      'Individual farmers, group of farmers, cooperatives, panchayats, and FPOs.',
    ],
    documentsRequired: ['Aadhaar Card', 'Land Ownership Proof', 'Bank Account Details', 'Water Source Declaration'],
    officialUrl: 'https://pmkusum.mnre.gov.in/',
    sourceLabel: 'pmkusum.mnre.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'pkvy',
    name: 'Paramparagat Krishi Vikas Yojana (PKVY)',
    shortName: 'PKVY Organic',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Organic Farming',
    benefitSummary: 'Promotes cluster-based organic farming with financial assistance for organic inputs, PGS-India certification, and marketing support.',
    eligibility: [
      'Farmers forming organic clusters (typically 20 hectares or 50+ acres) through state implementing agencies.',
    ],
    documentsRequired: ['Aadhaar Card', 'Land Holding Document', 'Cluster Group Registration'],
    officialUrl: 'https://pgsindia-ncof.gov.in/',
    sourceLabel: 'pgsindia-ncof.gov.in',
    lastVerified: '2026-12-01',
  },
];
